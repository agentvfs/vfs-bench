import argparse
import asyncio

from vfsbench import EnterpriseOps


async def replay(options):
    dataset = EnterpriseOps()
    tasks = dataset.get_tasks(options.task) if options.task else [
        task for task in dataset if "solution/solve.sh" in task._bindings
    ]
    if any("solution/solve.sh" not in task._bindings for task in tasks):
        raise ValueError("The selected task has no reference solution")
    slots = asyncio.Semaphore(options.jobs)

    async def run(task):
        async with slots, task.start() as trial:
            script = await asyncio.to_thread(
                lambda: task.file("solution/solve.sh").read_text())
            result = await trial.exec(script)
            grade = await trial.verify()
            passed = result.return_code == 0 and grade.reward == 1
            print(task.id,
                  grade.reward,
                  grade.details["verifiers_passed"],
                  "/",
                  grade.details["verifiers"],
                  result.stderr if not passed else "",
                  flush=True)
            return passed

    results = await asyncio.gather(*(run(task) for task in tasks))
    print(f"{sum(results)}/{len(results)} reference solutions passed",
          flush=True)
    return all(results)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--task", action="append")
    parser.add_argument("--jobs", type=int, default=4)
    raise SystemExit(not asyncio.run(replay(parser.parse_args())))
