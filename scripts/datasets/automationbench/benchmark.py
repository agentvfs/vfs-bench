"""Time concurrent AutomationBench trials against an isolated local controller.

Run `python scripts/datasets/automationbench/benchmark.py` in an installed
checkout. Pass --count and --concurrency to change the default batch of 100.
Each batch opens the same finance task in parallel, then checks the workspace,
per-run mock call counter and no-op verifier before closing every trial.
The GET below goes through the simulated API CLI, never to an external service.

With psutil installed, use --memory --count 500 --concurrency 100 to sample
five batches in one controller. RSS sums the controller and its live child
processes at the same instant. Shared pages may count in multiple processes.
Peaks are sampled, so short spikes can be missed.
"""

import argparse
import asyncio
import json
import os
import secrets
from time import perf_counter
from unittest.mock import patch

from aiohttp.test_utils import TestServer
from vfsbench import AutomationBench, Trial, TrialConfig
from vfsbench._mock_server import Registry, application

TASK = "finance-invoice-email-extract"
MARKER = "/workspace/trial-id"
MESSAGES = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
GET = f"""api fetch '{{"method":"GET","url":"{MESSAGES}"}}'"""


class Memory:
    interval = 0.1

    def __init__(self):
        try:
            import psutil
        except ImportError:
            raise SystemExit("--memory requires pip install psutil") from None
        self.process = psutil.Process()
        self.batches = []
        self.peak = self.batch_peak = {"total_mib": 0}
        self.baseline = self.sample()

    def sample(self):
        import psutil

        controller = self.process.memory_info().rss
        workers = []
        for child in self.process.children(recursive=True):
            try:
                workers.append(child.memory_info().rss)
            except psutil.NoSuchProcess:
                continue  # Worker exited between enumeration and the read.
        children = sum(workers)
        point = dict(total_mib=round((controller + children) / 2**20, 2),
                     controller_mib=round(controller / 2**20, 2),
                     children_mib=round(children / 2**20, 2),
                     children=len(workers))
        if point["total_mib"] > self.peak["total_mib"]:
            self.peak = point
        if point["total_mib"] > self.batch_peak["total_mib"]:
            self.batch_peak = point
        return point

    async def poll(self):
        while True:
            await asyncio.sleep(self.interval)
            self.sample()


async def prepare(trial):
    await trial.start()
    await trial.workspace.vfs.write(MARKER, trial.id.encode())


async def check(trial):
    if await trial.workspace.vfs.read(MARKER) != trial.id.encode():
        raise RuntimeError(f"Workspace isolation failed for {trial.id}")
    result = await trial.exec(GET)
    if result.return_code or not json.loads(result.stdout).get("messages"):
        raise RuntimeError(f"Mock read failed for {trial.id}: {result.stderr}")
    state = await trial.service_state("automationbench")
    meta = next(
        json.loads(row["doc"]) for row in state["doc"]
        if row["name"] == "meta")
    if meta["task"] != trial.task.upstream_id or meta["calls"] != 1:
        raise RuntimeError(f"Unexpected service state for {trial.id}")
    # Waiting for a grader slot must not retain an extra copy of the world.
    del state, meta, result
    if (await trial.verify()).reward != 0:
        raise RuntimeError(f"Read-only trial {trial.id} earned a reward")


async def phase(trials, action):
    started = perf_counter()
    async with asyncio.TaskGroup() as group:
        for trial in trials:
            group.create_task(action(trial))
    return perf_counter() - started


async def benchmark(count, concurrency, *, memory=False):
    if not memory:
        return await run(count, concurrency)
    rss = Memory()
    async with asyncio.TaskGroup() as group:
        sampler = group.create_task(rss.poll())
        try:
            result = await run(count, concurrency, rss)
        finally:
            sampler.cancel()
    final = rss.sample()
    result["memory"] = dict(sample_interval_sec=rss.interval,
                            baseline=rss.baseline,
                            peak=rss.peak,
                            batches=rss.batches,
                            after_shutdown=final)
    return result


async def run(count, concurrency, rss=None):
    task = AutomationBench()[TASK]
    registry = Registry()
    token = secrets.token_hex()
    peak = 0
    startup = checks = cleanup = 0.0
    started = perf_counter()
    with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": token}):
        async with TestServer(application(token, registry)) as server:
            config = TrialConfig(server_url=str(server.make_url("/")))
            for i in range(0, count, concurrency):
                batch_start = perf_counter()
                size = min(concurrency, count - i)
                trials = [task.start(config=config) for _ in range(size)]
                try:
                    startup += await phase(trials, prepare)
                    active = set(registry.runs)
                    if len(active) != size or active != {t.id for t in trials}:
                        raise RuntimeError("Not all trials are open")
                    peak = max(peak, len(active))
                    if rss:
                        opened = rss.sample()
                    checks += await phase(trials, check)
                    if rss:
                        rss.sample()
                finally:
                    cleanup += await phase(trials, Trial.close)
                del trials
                if registry.runs or registry.pending:
                    raise RuntimeError("The controller retained active runs")
                if rss:
                    closed = rss.sample()
                    rss.batches.append(
                        dict(count=size,
                             wall_sec=round(perf_counter() - batch_start, 3),
                             after_start=opened,
                             peak=rss.batch_peak,
                             after_close=closed))
                    rss.batch_peak = closed
            shutdown = perf_counter()
        cleanup += perf_counter() - shutdown
    return dict(task=TASK,
                count=count,
                concurrency=concurrency,
                peak_open=peak,
                wall_sec=round(perf_counter() - started, 3),
                startup_sec=round(startup, 3),
                check_sec=round(checks, 3),
                cleanup_sec=round(cleanup, 3))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--count", type=int, default=100)
    parser.add_argument("--concurrency", type=int, default=100)
    parser.add_argument("--memory",
                        action="store_true",
                        help="Sample per-batch process tree RSS with psutil")
    args = parser.parse_args()
    if min(args.count, args.concurrency) < 1:
        parser.error("count and concurrency must be positive")
    report = asyncio.run(
        benchmark(args.count, args.concurrency, memory=args.memory))
    print(json.dumps(report))
