import asyncio

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.demo import resolve_inspection_scope
from backend.storage import connect, initialize
from backend.vsf.config import VsfSettings
from backend.vsf.inbox import Wakeup, enqueue, finish
from backend.vsf.runtime import RoleRuntime
from backend.vsf.story_run import StoryRun


class Farm:
    def __init__(self):
        self.pending = []
        self.steps = []
        self.status = "open"

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        return None

    async def get(self, path, **kwargs):
        if path == "/api/v1/approvals":
            return {"items": self.pending}
        if path == "/api/v1/incidents":
            return {"items": [{"incident_id": "INC-0001", "status": self.status, "targets": ["INV-09.PV07"]}]}
        return {"status": self.status}

    async def post(self, path, body):
        self.steps.append((path, body))
        if path.endswith("/decision"):
            self.pending.clear()
        return {}

    async def health(self):
        return {"playback": {"time": "2026-12-05T09:45:00+08:00"}}


def test_prompt_starts_manager_then_handoff_and_human_decision(tmp_path, monkeypatch):
    path = tmp_path / "story.sqlite"
    initialize(path)
    settings = VsfSettings("http://localhost", "plant-a", {}, True)
    story = StoryRun(path, settings, "rain", "run-a")
    story.initialize()
    mgr = RoleRuntime(path, settings, "farm_manager", story=story)
    pe = RoleRuntime(path, settings, "platform_engineer", story=story)
    farm = Farm()
    monkeypatch.setattr("backend.vsf.story_run.VsfClient", lambda *_: farm)
    app = FastAPI()
    app.include_router(story.router(lambda: resolve_inspection_scope(path, "alice")))
    client = TestClient(app)

    with connect(path) as db, db:
        enqueue(db, 1, [Wakeup("pe", None, "routine.startup"), Wakeup("pe", "INC-0002", "anomaly.detected")])
    asyncio.run(story.tick())
    assert not mgr._claim() and not pe._claim() and not farm.steps
    assert client.post("/api/story/start", json={"run_id": "old", "prompt": "Check the farm"}).status_code == 409
    for prompt in ("Check the farm", "duplicate"):
        assert client.post("/api/story/start", json={"run_id": "run-a", "prompt": prompt}).is_success
    asyncio.run(story.tick())
    assert story.state()["prompt"] == "Check the farm"
    first, = mgr._claim()
    assert first.reason == "operator.start"
    with connect(path) as db, db:
        enqueue(db, 2, [Wakeup("pe", "INC-0001", "handoff")])
    assert not pe._claim()
    with connect(path) as db:
        finish(db, first.id, "done")
    specialist, = pe._claim()
    assert specialist.incident_id == "INC-0001"
    with connect(path) as db:
        finish(db, specialist.id, "done")

    farm.pending.append({"approval_id": "APR-1", "incident_id": "INC-0001", "approver_role": "human"})
    before = len(farm.steps)
    asyncio.run(story.tick())
    asyncio.run(story.tick())
    assert story.state()["phase"] == "approval" and len(farm.steps) == before
    assert client.post("/api/story/approvals/APR-1", json={"run_id": "old", "decision": "approve"}).status_code == 409
    assert client.post("/api/story/approvals/APR-1", json={"run_id": "run-a", "decision": "approve"}).is_success
    assert client.post("/api/story/approvals/APR-1", json={"run_id": "run-a", "decision": "approve"}).status_code == 409
    asyncio.run(story.tick())
    assert story.state()["phase"] == "running" and farm.steps[-1][1]["advance_minutes"] == 5
    farm.status = "resolved"
    asyncio.run(story.tick())
    assert story.state()["phase"] == "done"


def test_specialist_receives_and_answers_the_sending_agents_question(tmp_path):
    import json

    path = tmp_path / "story.sqlite"
    initialize(path)
    story = StoryRun(path, VsfSettings("http://localhost", "plant-a", {}, True), "dust", "run-a")
    story.initialize()
    question = "Engineering, which six strings are losing output?"
    with connect(path) as db, db:
        data = {"from": "mgr", "to": "pe", "summary": question}
        db.execute("INSERT INTO vsf_events VALUES (1,'handoff','10:25','INC-0002',?)",
                   (json.dumps({"data": data}),))
        enqueue(db, 1, [Wakeup("pe", "INC-0002", "handoff")])
        db.execute("UPDATE vsf_inbox SET run_id='engineer-turn'")
        assert story.handoffs(db, "engineer-turn") == [{"seq": 1, "sender": "mgr", "question": question}]
        assert not story.handoffs(db, "unrelated-turn")
    story.record_reply("engineer-turn", "pe", "Strings 7–12 are at 80% of baseline.")
    reply, = story.replies()
    assert (reply["agent"], reply["to"], reply["after_seq"]) == ("pe", "mgr", 1)
