import argparse
import asyncio
import json
import shlex
from pathlib import PurePosixPath

from vfsbench import TrialConfig, UltraTerminals


async def check(task, config):
    async with task.start(config=config) as empty:
        negative = (await empty.verify()).reward
    async with task.start(config=config) as trial:
        # Harbor uploads this directory only when running its oracle agent.
        for asset in task.manifest.get("source_assets", []):
            if asset["role"] == "oracle":
                dest = PurePosixPath("/") / asset["target"]
                await trial.exec(shlex.join(["mkdir", "-p", str(dest.parent)]))
                data = await asyncio.to_thread(task.file, asset["target"])
                await trial.workspace.vfs.write(str(dest), data.read_bytes())
        script = await asyncio.to_thread(task.file, "solution/solve.sh")
        result = await trial.exec(script.read_text())
        if result.return_code:
            raise RuntimeError(f"{task.id}: {result.stderr}")
        verdict = await trial.verify()
    if (negative, verdict.reward) != (0, 1):
        raise ValueError(f"{task.id}: empty={negative}, reference={verdict}")
    return dict(task=task.id, empty=negative, reference=verdict.reward)


async def replay(ids, concurrency, engine):
    if concurrency < 1:
        raise ValueError("Concurrency must be positive")
    slots = asyncio.Semaphore(concurrency)
    config = TrialConfig(suite_options={"spreadsheet_engine": engine})

    async def run(task):
        async with slots:
            return await check(task, config)

    tasks = UltraTerminals().get_tasks(ids)
    for done in asyncio.as_completed([run(task) for task in tasks]):
        print(json.dumps(await done), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--task", action="append")
    parser.add_argument("--concurrency", type=int, default=4)
    parser.add_argument("--spreadsheet-engine",
                        choices=("formulon", "libreoffice"),
                        default="formulon")
    args = parser.parse_args()
    asyncio.run(replay(args.task, args.concurrency, args.spreadsheet_engine))
