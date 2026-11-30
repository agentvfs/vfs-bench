import argparse
import asyncio
import json
import sys
from pathlib import Path

from commands import command
from vfsbench import ERPBench


async def replay(options):
    sys.path.insert(0, str(options.source.resolve() / "benchmark"))
    from erpbench100.evaluation import POLICIES, policy_steps, run_episode

    dataset = ERPBench()
    tasks = [dataset[name]
             for name in options.task] if options.task else dataset
    policies = options.policy or POLICIES
    semaphore = asyncio.Semaphore(options.jobs)

    async def run(task, policy):
        async with semaphore:
            spec = json.loads(task.file("verifier/task.json").read_bytes())
            steps = [] if policy == "untouched" else policy_steps(spec, policy)
            expected = run_episode(spec, steps)["verdict"]
            async with task.start() as trial:
                meta = await trial.service_state("erpbench")
                rows = meta["baseline"]["drive_files"]
                names = {r["file_id"]: r["name"] for r in rows}
                for step in steps:
                    await trial.exec(command(step, names, task.id))
                result = await trial.verify()
            checks = result.details["checks"]
            differences = [
                row["id"] for row in expected["checks"]
                if checks[row["id"]] != row["passed"]
            ]
            print(task.id, policy, result.reward, *differences, flush=True)
            return not differences and expected["reward"] == result.reward

    results = await asyncio.gather(*(run(task, p) for task in tasks
                                     for p in policies))
    print(f"{sum(results)}/{len(results)} matched upstream", flush=True)
    return all(results)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source",
                        type=Path,
                        required=True,
                        help="Pinned upstream checkout")
    parser.add_argument("--task", action="append")
    parser.add_argument("--policy", action="append")
    parser.add_argument("--jobs", type=int, default=4)
    raise SystemExit(not asyncio.run(replay(parser.parse_args())))
