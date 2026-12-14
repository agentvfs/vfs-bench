import asyncio
import json
import shlex
from pathlib import Path

from vfsbench import EnterpriseOps

from tests.support import mock_controller

RULES = (Path(__file__).resolve().parents[3] /
         "vfs-bench-2/datasets/enterpriseops/graders/outcomes.json")
UNRELATED = "Printer offline in the accounting office."


def command(tool, args):
    return f"sn-csm-server {tool} {shlex.quote(json.dumps(args))}"


def mutations(task, script, checks):
    lines = script.splitlines()
    queries = " ".join(check["query"] for check in checks)
    for i, line in enumerate(lines):
        if not line.startswith("sn-csm-server "):
            continue
        _, tool, raw = shlex.split(line)
        args = json.loads(raw)
        edits = {}
        if tool == "send-notification":
            edits["recipient"] = {"email": "unrelated@example.test"}
            after = command(tool, {**args, **edits["recipient"]})
            yield f"extra_{args['case_id']}_{i}", f"{script}\n{after}"
        elif tool == "create-new-account" and task.id.endswith("9622ac64"):
            edits["domain"] = {"email_domain": "wrong.example"}
        elif tool == "create-new-case":
            if task.id.endswith("9622ac64"):
                edits["asset"] = {"installed_product_id": None}
            elif "short_description" in queries:
                edits["description"] = {"short_description": UNRELATED}
        elif tool == "create-knowledge" and "body" in queries:
            edits["article"] = {"body": UNRELATED}
        elif ((tool == "update-case" and task.id.endswith("071a72ab")
               and args.get("state") == "closed") or
              (tool == "link-new-case-sla" and task.id.endswith("910b176a"))):
            yield f"omit_{tool}_{i}", "\n".join(lines[:i] + lines[i + 1:])
        for name, change in edits.items():
            altered = command(tool, {**args, **change})
            yield f"{name}_{i}", "\n".join(
                [*lines[:i], altered, *lines[i + 1:]])


async def audit(task, config, checks):
    reference = task.file("solution/solve.sh").read_text()
    attempts = [("reference", reference), ("blank", "")]
    if checks:
        attempts.extend(mutations(task, reference, checks))
    record = {"id": task.id, "scores": {}, "upstream": {}}
    for label, script in attempts:
        async with task.start(config=config) as trial:
            if script:
                result = await trial.exec(script)
                if result.return_code:
                    raise RuntimeError(f"{task.id} {label}: {result.stderr}")
            grade = await trial.verify()
            record["scores"][label] = grade.reward
            record["upstream"][label] = grade.details.get(
                "upstream_score", grade.reward)
            if grade.reward != int(label == "reference"):
                failures = [
                    k for k, v in grade.details["checks"].items() if not v
                ]
                raise ValueError(f"{task.id} {label}: {failures}")
    return record


async def main():
    checks = json.loads(RULES.read_bytes())
    tasks = [
        t for t in EnterpriseOps(local_files_only=True)
        if t.manifest["domain"] == "csm"
    ]
    if not checks.keys() <= {t.id for t in tasks}:
        raise ValueError("Stale CSM task rules")
    async with mock_controller() as config:
        for i in range(0, len(tasks), 4):
            group = [
                audit(t, config, checks.get(t.id)) for t in tasks[i:i + 4]
            ]
            for row in await asyncio.gather(*group):
                print(json.dumps(row), flush=True)


if __name__ == "__main__":
    asyncio.run(main())
