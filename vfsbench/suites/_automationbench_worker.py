import asyncio
import os
import sys
import tempfile
from contextlib import AsyncExitStack
from pathlib import Path

from ..constants import DEFAULT_AUTOMATION_WORKERS, MAX_AUTOMATION_WORKERS
from ._automationbench_grading import resources_path, rubric_inputs
from ._complexmcp_stdio import stdio_process


class AutomationWorkers:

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

    async def request(self, op: str, **kwargs) -> dict:
        stack, worker = await self.available.get()
        try:
            if worker is None:
                await asyncio.to_thread(rubric_inputs)
                script = resources_path() / "graders/engine.py"
                root = stack.enter_context(tempfile.TemporaryDirectory())
                worker = await stack.enter_async_context(
                    stdio_process(Path(root),
                                  sys.executable,
                                  "-I",
                                  "-B",
                                  script,
                                  env={"TZ": "UTC"}))
            return await worker.request(op, **kwargs)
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
        elif op == "grade":
            return await self.workers.request(op,
                                              snapshot=self.snapshot,
                                              **kwargs)
        elif op == "call":
            reply = await self.workers.request(op,
                                               snapshot=self.snapshot,
                                               tool=kwargs["tool"],
                                               args=kwargs["args"])
            if reply["snapshot"] is not None:
                self.snapshot = reply["snapshot"]
            return reply["text"]
        else:
            raise ValueError(f"Unknown AutomationBench operation {op}")
