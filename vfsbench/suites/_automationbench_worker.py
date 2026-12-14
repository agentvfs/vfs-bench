"""Keep AutomationBench state per run, share only stateless Node workers."""
import asyncio
import os
import tempfile
from contextlib import AsyncExitStack
from pathlib import Path

from ..constants import DEFAULT_AUTOMATION_WORKERS, MAX_AUTOMATION_WORKERS
from ._automationbench_grading import resources_path
from ._complexmcp_stdio import _stdio_run


class AutomationWorkers:
    """One bounded pool per controller. Idle trials need no Node process."""

    def __init__(self, size: int | None = None):
        if size is None:
            size = int(
                os.getenv("VFSBENCH_AUTOMATION_WORKERS",
                          str(DEFAULT_AUTOMATION_WORKERS)))
        if not 1 <= size <= MAX_AUTOMATION_WORKERS:
            raise ValueError(
                f"Expected 1 to {MAX_AUTOMATION_WORKERS} automation workers")
        self.available = asyncio.LifoQueue(maxsize=size)
        self.resources = [AsyncExitStack() for _ in range(size)]
        for stack in self.resources:
            self.available.put_nowait((stack, None))

    async def call(self, tool: str, args: dict, snapshot: dict) -> dict:
        stack, worker = await self.available.get()
        try:
            if worker is None:
                script = resources_path() / "mocks/automationbench/worker.mjs"
                root = stack.enter_context(tempfile.TemporaryDirectory())
                worker = await stack.enter_async_context(
                    _stdio_run(Path(root), script))
            # Search and encoding never consult or mutate the world.
            state = snapshot if tool == "api_fetch" else None
            return await worker.request("call",
                                        snapshot=state,
                                        tool=tool,
                                        args=args)
        except BaseException:
            # Never reuse an interrupted pipe or leave a failed child alive.
            worker = None
            await stack.aclose()
            raise
        finally:
            self.available.put_nowait((stack, worker))

    async def close(self) -> None:
        await asyncio.gather(*(stack.aclose() for stack in self.resources))


class AutomationRun:
    """Registry.live serializes updates to the two documents."""

    def __init__(self, workers: AutomationWorkers):
        self.workers = workers
        self.snapshot = None

    async def request(self, op, **kwargs):
        if op in ("init", "load"):
            snapshot = kwargs["fixture" if op == "init" else "snapshot"]
            docs = snapshot["doc"]
            names = {row["name"] for row in docs}
            if (len(docs) != 2 or names != {"meta", "world"}
                    or not all(isinstance(row["doc"], str) for row in docs)):
                raise ValueError("Expected an AutomationBench fixture")
            # Clones share only the immutable strings.
            self.snapshot = {
                "doc": [{
                    "name": row["name"],
                    "doc": row["doc"]
                } for row in docs]
            }
        elif op in ("state", "snapshot"):
            return self.snapshot
        elif op == "call":
            reply = await self.workers.call(kwargs["tool"], kwargs["args"],
                                            self.snapshot)
            if reply["snapshot"] is not None:
                self.snapshot = reply["snapshot"]
            return reply["text"]
        else:
            raise ValueError(f"Unknown AutomationBench operation {op}")
