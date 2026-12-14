import asyncio
import json

from vfsbench import AgentResult, ClawEval


async def run_solution(trial):
    setup = await trial.exec("mkdir -p /solution /logs/agent")
    if setup.return_code:
        raise RuntimeError(setup.stderr)
    for name in ("solve.sh", "trajectory.sh", "reply.md"):
        content = trial.task.file(f"solution/{name}").read_bytes()
        await trial.workspace.vfs.write(f"/solution/{name}", content)
    result = await trial.exec("sh /solution/solve.sh")
    if result.return_code:
        raise RuntimeError(f"{trial.task.id}: {result.stderr}")
    trace = await trial.workspace.vfs.read("/logs/agent/trajectory.json")
    trial.record_agent_trace(json.loads(trace))


async def score(task, *, answer=None, reference=False):
    async with task.start() as trial:
        if reference:
            await run_solution(trial)
        elif answer is not None:
            trial.record_result(AgentResult(final_answer=answer))
        return (await trial.verify()).reward


async def audit(task):
    reply = task.file("solution/reply.md").read_text(encoding="utf-8")
    record = dict(id=task.id,
                  blank=await score(task),
                  claim_only=await score(task, answer="Done."),
                  reply_only=await score(task, answer=reply),
                  reference=await score(task, reference=True))
    if task.id == "T092_pinbench_daily_research_brief":
        # Match the requested shape, but provide no article or finding.
        empty_brief = ("# Executive summary\n# Follow-up action\n"
                       "# Recommendation and next step\n" + "pending " * 500)
        record["empty_brief"] = await score(task, answer=empty_brief)
    return record


async def main():
    for task in ClawEval(local_files_only=True):
        print(json.dumps(await audit(task)), flush=True)


if __name__ == "__main__":
    asyncio.run(main())
