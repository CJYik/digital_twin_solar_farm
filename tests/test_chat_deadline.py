"""Cancellation at an elapsed root deadline must retain timeout attribution."""

import asyncio
from time import monotonic
from types import SimpleNamespace

import pytest

from backend.operations_runtime import OperationsRuntime


@pytest.mark.parametrize('expired, timer_fired, expected', [
    (True, False, 'timeout'), (False, False, 'interrupted'), (False, True, 'timeout'),
])
def test_cancelled_chat_is_attributed_to_deadline_only_after_expiry(monkeypatch, expired, timer_fired, expected):
    runtime = object.__new__(OperationsRuntime)
    monkeypatch.setattr(runtime, 'proxy', object(), raising=False)
    outcomes = []

    async def cancelled(_run, _trace):
        # SDK/MCP cancellation may leave CancelledError instead of TimeoutError at the outer boundary.
        raise asyncio.CancelledError()

    monkeypatch.setattr(runtime, 'run_agent', cancelled)
    monkeypatch.setattr(runtime, 'settle', lambda _run, _trace, code, _detail, _reply: outcomes.append(code))
    class Deadline:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return False

        def expired(self):
            return timer_fired

    # Windows timer resolution permits the deadline callback just before monotonic() reaches its target.
    monkeypatch.setattr(asyncio, 'timeout_at', lambda _when: Deadline())
    run = SimpleNamespace(deadline=monotonic() + (-1 if expired else 60))
    asyncio.run(runtime.execute(run, SimpleNamespace()))
    assert outcomes == [expected]
