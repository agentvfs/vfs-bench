import asyncio
import json
import shlex

from vfsbench import ERPBench

from tests.support import mock_controller

SUBMIT = "erpbench submit-answer "


def submissions(task):
    script = task.file("solution/solve.sh").read_text()
    prefix, command = script.split(SUBMIT)
    payload, readback = command.strip().splitlines()
    if readback != "erpbench get-submission":
        raise ValueError(f"{task.id}: missing submission readback")
    arg, = shlex.split(payload)
    answers = json.loads(arg)["answers"]
    spec = json.loads(task.file("verifier/task.json").read_bytes())
    schema = spec["answer_schema"]
    if not {"primary_record", "decision_status"} <= set(schema["required"]):
        raise ValueError(f"{task.id}: changed answer contract")
    statuses = schema["properties"]["decision_status"]["enum"]
    alternative, = (s for s in statuses if s != answers["decision_status"])
    changes = {
        "reference": {},
        "wrong_status": {
            "decision_status": alternative
        },
        "wrong_record": {
            "primary_record": answers["primary_record"] + "-X"
        },
    }
    for name, change in changes.items():
        submitted = {**answers, **change}
        data = shlex.quote(json.dumps({"answers": submitted}))
        yield name, f"{prefix}{SUBMIT}{data}\n{readback}\n", submitted


async def audit(task, config):
    record = {"id": task.id, "upstream": {}}
    for name, script, expected in submissions(task):
        async with task.start(config=config) as trial:
            result = await trial.exec(script)
            if result.return_code:
                raise RuntimeError(f"{task.id}: {result.stderr}")
            # Verify the mutated answer actually reached the durable state.
            readback = json.loads(result.stdout.splitlines()[-1])
            if readback["answers"] != expected:
                raise ValueError(f"{task.id}: unexpected readback for {name}")
            grade = await trial.verify()
            target = 1 if name == "reference" else 0.97
            if grade.reward != target:
                raise ValueError(
                    f"{task.id} {name}: {grade.reward} != {target}")
            record[name] = grade.reward
            record["upstream"][name] = grade.details["upstream_score"]
            if grade.details["submission_matches"] != {
                    "primary_record": name != "wrong_record",
                    "decision_status": name != "wrong_status"
            }:
                raise ValueError(f"{task.id}: wrong diagnosis for {name}")
    return record


async def main():
    suite = ERPBench(local_files_only=True)
    async with mock_controller() as config:
        for index in range(0, len(suite), 2):
            batch = suite[index:index + 2]
            for row in await asyncio.gather(*(audit(t, config)
                                              for t in batch)):
                print(json.dumps(row), flush=True)


if __name__ == "__main__":
    asyncio.run(main())
