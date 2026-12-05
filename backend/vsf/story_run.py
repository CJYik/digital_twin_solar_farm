"""A prompt-started investigation on one isolated demo farm. The farm stays paused between steps."""
import asyncio
import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..demo import FarmReadScope
from ..storage import connect
from .agent_feed import agent_feed
from .client import VsfClient, VsfError
from .config import VsfSettings
from .inbox import Wakeup, enqueue

logger = logging.getLogger(__name__)
Story = Literal["dust", "crack", "rain"]


class Start(BaseModel):
    run_id: str
    prompt: str = Field(min_length=1, max_length=4000)


class Decision(BaseModel):
    run_id: str
    decision: Literal["approve", "reject"]


class StoryRun:
    def __init__(self, path: Path, settings: VsfSettings, story: Story, run_id: str, *, model_ready: bool = True):
        self.path, self.settings, self.story, self.run_id = path, settings, story, run_id
        self.lock = asyncio.Lock()
        self.model_ready = model_ready

    def initialize(self):
        with connect(self.path) as db, db:
            db.execute("""CREATE TABLE IF NOT EXISTS story_run (
                id TEXT PRIMARY KEY, phase TEXT NOT NULL, prompt TEXT, incident TEXT, detail TEXT)""")
            db.execute("INSERT OR IGNORE INTO story_run(id,phase) VALUES (?, 'ready')", (self.run_id,))
            db.execute("""CREATE TABLE IF NOT EXISTS story_replies (
                       run_id TEXT PRIMARY KEY, role TEXT NOT NULL, time TEXT NOT NULL, text TEXT NOT NULL)""")

            if "after_seq" not in {column[1] for column in db.execute("PRAGMA table_info(story_replies)")}:
                db.execute("ALTER TABLE story_replies ADD COLUMN after_seq INTEGER")

            db.execute("""CREATE TABLE IF NOT EXISTS story_cards (
                       source TEXT PRIMARY KEY, card TEXT NOT NULL)""")

    def feed(self, incident: str | None):
        items = []
        if incident:
            with connect(self.path) as db:
                before = None
                while len(items) < 200:
                    batch = agent_feed(db, 200, before, incident=incident)
                    items.extend(batch.items)
                    before = batch.next_before
                    if before is None:
                        break
        return items[:200]

    def cards(self):
        with connect(self.path) as db:
            return {row["source"]: json.loads(row["card"]) for row in db.execute("SELECT source,card FROM story_cards")}

    def record_reply(self, run_id: str, role: str, text: str):
        with connect(self.path) as db, db:
            db.execute("""INSERT OR IGNORE INTO story_replies(run_id,role,time,text,after_seq)
                       SELECT ?,?,time,?,seq FROM vsf_events ORDER BY seq DESC LIMIT 1""", (run_id, role, text))

    @staticmethod
    def handoffs(db, run_id):
        return [dict(row) for row in db.execute("""
            SELECT e.seq, json_extract(e.payload,'$.data.from') AS sender,
                   json_extract(e.payload,'$.data.summary') AS question
            FROM vsf_inbox i JOIN vsf_events e ON e.seq=i.seq AND e.incident_id=i.incident_id
            WHERE i.run_id=? AND e.type='handoff' AND json_extract(e.payload,'$.data.to')=i.role
            ORDER BY e.seq
        """, (run_id,))]

    def replies(self):
        with connect(self.path) as db:
            replies = []
            for row in db.execute("""SELECT run_id,role AS agent,time,text,'reply' AS kind,after_seq
                                     FROM story_replies ORDER BY rowid DESC LIMIT 50"""):
                reply = dict(row)
                addressed = self.handoffs(db, reply.pop("run_id"))
                if addressed:
                    reply["to"] = addressed[-1]["sender"]
                replies.append(reply)
            return replies

    def state(self):
        with connect(self.path) as db:
            row = db.execute("SELECT * FROM story_run WHERE id=?", (self.run_id,)).fetchone()
            return dict(row) | {"story": self.story}

    def start(self, prompt: str):
        with connect(self.path) as db, db:
            db.execute("UPDATE story_run SET phase='starting', prompt=? WHERE id=? AND phase='ready'",
                       (prompt, self.run_id))

    def update(self, phase: str, detail: str):
        with connect(self.path) as db, db:
            db.execute("UPDATE story_run SET phase=?, detail=? WHERE id=?", (phase, detail, self.run_id))

    async def begin(self, client: VsfClient, prompt: str):
        # At 10:25 the platform detector opens the real string anomaly. Module cases start at 09:45.
        if self.story != "crack":
            clock = (await client.health())["playback"]
            target = "2026-12-05T10:25:00+08:00"
            if datetime.fromisoformat(clock["time"]) < datetime.fromisoformat(target):
                await client.post("/admin/clock", {"set_time": target, "paused": True})
        module = "INV-12.PV03.M14"
        target_id = module if self.story == "crack" else "INV-09.PV07"
        incidents = (await client.get("/api/v1/incidents", limit=50))["items"]
        case = next((i for i in incidents if target_id in i["targets"] and i["status"] not in {"closed", "resolved"}), None)
        if not case and self.story == "crack":
            case = await client.post("/api/v1/incidents", {"title": "Operator requested a panel performance check",
                                     "targets": [module], "assignee": "mgr", "trigger": {"kind": "manual"}},
                                     idempotency_key=f"story-{self.run_id}")
        if not case:
            self.update("blocked", "The expected INV-09 anomaly did not open at the start of this run.")
            return
        incident = case["incident_id"]
        with connect(self.path) as db, db:
            db.execute("UPDATE story_run SET phase='running',incident=? WHERE id=?", (incident, self.run_id))
            enqueue(db, -1, [Wakeup("mgr", incident, "operator.start")])

    def work(self, incident: str):
        with connect(self.path) as db:
            return db.execute("""SELECT state,reason FROM vsf_inbox WHERE incident_id=?
                AND role IN ('pe','ops','mgr') AND state IN ('ready','claimed')
                AND (role='mgr' OR NOT EXISTS (
                    SELECT 1 FROM vsf_inbox WHERE reason='operator.start' AND state!='done'))
                ORDER BY seq""",
                              (incident,)).fetchall()

    def recover(self, incident: str) -> bool:
        """Retry one interrupted turn with its original idempotency keys and respect hard limits."""
        with connect(self.path) as db, db:
            run = db.execute("""SELECT run_id,status,error FROM vsf_runs WHERE incident_id=?
                              ORDER BY rowid DESC LIMIT 1""", (incident,)).fetchone()
            if not run or run["status"] != "failed":
                return True
            if run["error"] in {"workspace_limit", "context_limit"}:
                return False
            return bool(db.execute("""UPDATE vsf_inbox SET state='ready' WHERE run_id=?
                                   AND state='failed' AND attempts<2""", (run["run_id"],)).rowcount)

    async def approvals(self, client: VsfClient, incident: str):
        page = await client.get("/api/v1/approvals", status="pending")
        return [a for a in page["items"] if a.get("incident_id") == incident and a.get("approver_role") == "human"]

    async def outstanding(self, client: VsfClient, case: dict) -> bool:
        linked = case.get("linked") or {}
        for route, key, terminal in (
            ("tasks", "tasks", {"completed", "cancelled", "failed", "rejected"}),
            ("vendor-tickets", "vendor_tickets", {"closed"}),
            ("isolations", "isolations", {"completed", "rejected", "expired", "cancelled"}),
        ):
            for identity in linked.get(key, []):
                item = await client.get(f"/api/v1/{route}/{identity}")
                if item["status"] not in terminal:
                    return True
        return False

    async def tick(self):
        state = self.state()
        if state["phase"] not in {"starting", "running", "approval"}:
            return
        async with VsfClient(self.settings, "human") as client:
            if state["phase"] == "starting":
                await self.begin(client, state["prompt"])
                return
            incident = state["incident"]
            if await self.approvals(client, incident):
                if state["phase"] != "approval":
                    self.update("approval", "Your decision is needed before work continues.")
                return
            if state["phase"] == "approval":
                self.update("running", "")
            case = await client.get(f"/api/v1/incidents/{incident}")
            work = self.work(incident)
            if any(row["state"] == "claimed" for row in work):
                return
            if case["status"] in {"resolved", "closed"} and not await self.outstanding(client, case):
                self.update("done", f"{incident} is {case['status']}.")
                return
            if work:
                return
            if not self.recover(incident) and not await self.outstanding(client, case):
                self.update("blocked", "An agent could not finish its assigned work. See its run history.")
                return
            if self.work(incident):
                return
            if (await client.health())["playback"].get("end_of_data"):
                self.update("blocked", "Farm data ended before recovery could be verified.")
                return
            await client.post("/admin/clock", {"advance_minutes": 5, "paused": True})

    async def drive(self):
        while True:
            try:
                async with self.lock:
                    await self.tick()
            except VsfError as exc:
                if exc.status < 500:
                    self.update("blocked", exc.message)
                else:
                    logger.warning("Story farm unavailable (%s)", exc.code)
            await asyncio.sleep(1)

    def router(self, scope_source):
        router = APIRouter(prefix="/api/story")
        def verify(run_id: str, scope: FarmReadScope):
            if scope.persona.id != "alice" or scope.persona.role != "operator":
                raise HTTPException(403, "Only the operator can direct this run.")
            if run_id != self.run_id:
                raise HTTPException(409, "A different story run is open. Refresh the page.")

        @router.get("")
        async def status(scope: Annotated[FarmReadScope, Depends(scope_source)]):
            state = self.state()
            approvals = []
            if state["phase"] == "approval":
                async with VsfClient(self.settings, "human") as client:
                    approvals = await self.approvals(client, state["incident"])
            return state | {"approvals": approvals, "replies": self.replies(), "cards": self.cards(),
                            "feed": self.feed(state["incident"])}

        @router.post("/start")
        async def start_run(body: Start, scope: Annotated[FarmReadScope, Depends(scope_source)]):
            verify(body.run_id, scope)
            if not self.model_ready:
                raise HTTPException(503, "Configure the agent model before starting the investigation.")
            if not body.prompt.strip():
                raise HTTPException(422, "Enter an investigation request.")
            self.start(body.prompt.strip())
            return self.state()

        @router.post("/approvals/{approval_id}")
        async def decide(approval_id: str, body: Decision, scope: Annotated[FarmReadScope, Depends(scope_source)]):
            verify(body.run_id, scope)
            async with self.lock, VsfClient(self.settings, "human") as client:
                state = self.state()
                pending = await self.approvals(client, state["incident"])
                if not any(a["approval_id"] == approval_id for a in pending):
                    raise HTTPException(409, "This approval is no longer pending for this run.")
                try:
                    return await client.post(f"/api/v1/approvals/{approval_id}/decision",
                                             {"decision": body.decision, "comment": "Operator decision in story chat."})
                except VsfError as exc:
                    raise HTTPException(exc.status, exc.message) from exc
        return router
