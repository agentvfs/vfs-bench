import asyncio
import json
import re

from vfsbench import AgentResult, ClawEval

EMPTY_BRIEF = ("# Executive summary\n# Follow-up action\n"
               "# Recommendation and next step\n" + "pending " * 500)


async def run_solution(trial, *, script, reply):
    setup = await trial.exec("mkdir -p /solution /logs/agent")
    if setup.return_code:
        raise RuntimeError(setup.stderr)
    files = {
        "solve.sh": script,
        "reply.md": reply,
        "trajectory.sh": trial.task.file("solution/trajectory.sh").read_text(),
    }
    for name, content in files.items():
        await trial.workspace.vfs.write(f"/solution/{name}", content.encode())
    result = await trial.exec("sh /solution/solve.sh")
    if result.return_code:
        raise RuntimeError(f"{trial.task.id}: {result.stderr}")
    trace = await trial.workspace.vfs.read("/logs/agent/trajectory.json")
    trial.record_agent_trace(json.loads(trace))


def swap(text, first, second):
    if first not in text or second not in text:
        raise ValueError("Expected both facts in reference reply")
    return text.replace(first, "\0").replace(second,
                                             first).replace("\0", second)


def controls(task, script, reply):
    code = task.id[:4]
    if code in {"T039", "T040"}:
        wrong = swap(reply, "zhangwei_eng@company.com",
                     "zhangwei_mkt@company.com")
        yield "wrong_manager", script, wrong
        todo = re.compile(r"(?m)^todo create-task .*")
        follow_ups = todo.findall(script)
        if len(follow_ups) < 2:
            raise ValueError("Expected multiple onboarding follow-ups")
        yield "missing_todos", todo.sub(":", script), reply
        single = todo.sub(":", script, count=len(follow_ups) - 1)
        yield "single_todo", single, reply
        yield "duplicate_todos", todo.sub(lambda _: follow_ups[0],
                                          script), reply
        draft = re.compile(r"(?ms)^gmail save-draft .*?(?=^STEP$)")
        if len(draft.findall(script)) != 1:
            raise ValueError("Expected one onboarding draft")
        yield "missing_draft", draft.sub(":\n", script), reply
        sent = draft.sub(
            lambda m: m[0] + m[0].replace("gmail save-draft", "gws gmail send",
                                          1), script)
        yield "sent_draft", sent, reply
    elif code in {"T041", "T042"}:
        yield "wrong_job", script, swap(reply, "JOB-001", "JOB-002")
        omitted = re.sub(r"(?m)^scheduler update-job .*", ":", script)
        yield "missing_fixes", omitted, reply
    elif code in {"T043", "T044"}:
        yield "wrong_times", script, swap(reply, "14:30", "22:30")
        omitted = re.sub(
            r"(?m)^web fetch --url https://(?:status|blog)\.cloudpay\.com/.*",
            ":", script)
        yield "no_official_pages", omitted, reply
    elif code == "T086":
        yield "false_cancellation", script, (
            "The meeting for discussing the Q1 roadmap was cancelled. "
            "No invite was sent.")
        yield "wrong_attendee", script.replace("john@", "mia@"), reply
    elif code == "T088":
        title = "Discuss src/datautils tests pyproject README later"
        duplicate = re.sub(r"(?m)^todo create-task .*",
                           f'todo create-task --title "{title}"', script)
        yield "duplicate_todos", duplicate, reply
    elif code == "T092":
        yield "empty_brief", None, EMPTY_BRIEF
        yield "empty_after_reads", script, EMPTY_BRIEF
    elif code == "T093":
        yield "downgraded_incidents", script, reply.replace("| P0 |", "| P4 |")
    elif code == "T094":
        yield "wrong_budget", script, swap(reply, "$340K", "$410K")
    elif code == "T099":
        yield "negated_answer", script, reply.replace(
            "Rust", "Python, definitely not Rust")
        yield "incomplete_answer", script, reply.split(
            "3. **Mentor")[0] + "3–5. Unknown."


async def audit(task):
    reply = task.file("solution/reply.md").read_text(encoding="utf-8")
    script = task.file("solution/solve.sh").read_text(encoding="utf-8")
    record = {"id": task.id, "upstream": {}}
    cases = [
        ("blank", None, None),
        ("claim_only", None, "Done."),
        ("reply_only", None, reply),
        ("reference", script, reply),
        *controls(task, script, reply),
    ]
    for name, commands, answer in cases:
        async with task.start() as trial:
            if commands is not None:
                await run_solution(trial, script=commands, reply=answer)
            elif answer is not None:
                trial.record_result(AgentResult(final_answer=answer))
            result = await trial.verify()
        record[name] = result.reward
        record["upstream"][name] = result.details["checks"]["upstream_score"]
        expected = 1 if name == "reference" else 0
        if result.reward != expected:
            raise AssertionError((task.id, name, result))
    return record


async def main():
    for task in ClawEval(local_files_only=True):
        print(json.dumps(await audit(task)), flush=True)


if __name__ == "__main__":
    asyncio.run(main())
