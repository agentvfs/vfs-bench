import asyncio
import json
import shlex

from vfsbench import UltraTerminals


def reversed_write(task):
    seed = json.loads(task.file("inputs/world.json").read_bytes())
    target = json.loads(task.file("verifier/target.json").read_bytes())
    for app, records in seed.items():
        for key, fields in records.items():
            final = target[app].get(key, {})
            for field, value in fields.items():
                if isinstance(value, str) and final.get(field) == value:
                    # A final-state-only check cannot see this temporary edit.
                    return "\n".join(
                        shlex.join([
                            "apps", "update", app, key,
                            json.dumps({field: text})
                        ]) for text in (value + "-changed", value))
    raise ValueError(f"{task.id}: no unchanged text field")


async def audit(task):
    reference = task.file("solution/solve.sh").read_text().rstrip()
    partial, last = reference.rsplit("\n", 1)
    if not last.startswith("python3 /workspace/inputs/apps.py "):
        raise ValueError(f"{task.id}: unexpected last command")
    cases = {
        "reference": reference,
        "missing_write": partial,
        "restored_write": reference + "\n" + reversed_write(task),
    }
    row = {"id": task.id}
    for name, script in cases.items():
        async with task.start() as trial:
            result = await trial.exec(script)
            if result.return_code:
                raise RuntimeError(f"{task.id}: {result.stderr}")
            verdict = await trial.verify()
            row[name] = verdict.reward
            if not verdict.reward:
                row[name + "_reason"] = verdict.details["detail"]
    return row


async def main():
    for task in UltraTerminals(local_files_only=True):
        if task.metadata["pool"] == "business_automation":
            print(json.dumps(await audit(task)), flush=True)


if __name__ == "__main__":
    asyncio.run(main())
