import asyncio
import base64
import hashlib
import json
from functools import cache
from pathlib import Path

from ..verifier import TrialView, grader_slots


def resources_path():
    installed = Path(__file__).parent / "vendor/automationbench"
    if installed.is_dir():
        return installed
    return Path(
        __file__).resolve().parents[2] / "vfs-bench-2/datasets/automationbench"


def check_pin(name: str, data: bytes, expected: str) -> None:
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"AutomationBench {name} differs from its grader pin")


@cache
def rubric_inputs():
    directory = resources_path() / "graders"
    manifest = json.loads((directory / "manifest.json").read_bytes())
    for name, digest in manifest["runtime"].items():
        check_pin(name, (directory / name).read_bytes(), digest)
    for name, digest in manifest["reference"].items():
        check_pin(name, (directory / "reference" / name).read_bytes(), digest)
    return manifest["tasks"]


def pinned_task(task) -> bytes:
    pins = rubric_inputs()
    if task.id not in pins:
        raise ValueError(f"Unregistered AutomationBench task {task.id}")
    data = task.file("verifier/task.json").read_bytes()
    check_pin(task.id, data, pins[task.id]["files"]["task.json"])
    return data


async def grade(view: TrialView, *, timeout_sec: float, server, run_id: str,
                rubric: str):
    async with grader_slots(), asyncio.timeout(timeout_sec):
        data = await asyncio.to_thread(pinned_task, view.task)
        details = await server.grade_automationbench(
            run_id,
            base64.b64encode(data).decode("ascii"))
        if rubric == "upstream":
            details["audited"] = {
                "partial_credit": details["partial_credit"],
                "task_completed_correctly": details["task_completed_correctly"]
            }
            details.update(details["upstream"], rubric=rubric)
            for check in details["assertions"]:
                if "upstream_passed" in check:
                    check.update(audited_passed=check["passed"],
                                 passed=check["upstream_passed"])
        credit = details["partial_credit"]
        if not (0 <= credit <= 1
                and details["task_completed_correctly"] == float(credit == 1)):
            raise ValueError("Invalid AutomationBench reward")
        return dict(reward=credit, **details)
