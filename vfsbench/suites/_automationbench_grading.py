"""Validate the frozen rubric and run it in a separate Mirage workspace."""
import asyncio
import hashlib
import json
from functools import cache
from pathlib import Path

from ..verifier import TrialView, grader_slots

SCORES = ("partial_credit", "task_completed_correctly")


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
    """Cache only immutable shared code, schema and release pins."""
    directory = resources_path() / "graders"
    manifest = json.loads((directory / "manifest.json").read_bytes())
    port = (directory / "port.py").read_bytes()
    models = (directory / "models.json").read_bytes()
    check_pin("port", port, manifest["port_sha256"])
    check_pin("models", models, manifest["models_sha256"])
    pins = {
        name: row["files"]["task.json"]
        for name, row in manifest["tasks"].items()
    }
    program = b"\n".join([
        (directory / "model_runtime.py").read_bytes(),
        b'MODELS = json.loads(Path("/input/models.json").read_text())', port,
        (directory / "scoring.py").read_bytes(),
        (directory / "main.py").read_bytes()
    ])
    return program, models, pins


def pinned_task(task) -> bytes:
    pins = rubric_inputs()[2]
    if task.id not in pins:
        raise ValueError(f"Unregistered AutomationBench task {task.id}")
    data = task.file("verifier/task.json").read_bytes()
    check_pin(task.id, data, pins[task.id])
    return data


def select_review(details: dict) -> dict:
    """Preserve the upstream score and every assertion for comparison."""
    review = details.get("reviewed", details)
    return {
        **details,
        "rubric": "reviewed",
        "upstream": {
            key: details[key]
            for key in SCORES
        },
        **{
            key: review[key]
            for key in SCORES
        },
    }


async def grade(view: TrialView, *, timeout_sec: float, rubric="upstream"):
    from mirage.runtime.python.monty.runtime import MontyRuntime
    from mirage.types import MountMode, PathSpec
    from mirage.vfs.ram.ram import RAMVFS
    from mirage.workspace.workspace import Workspace

    # Wait for capacity before materializing per-run evidence. A queue of
    # hundreds of trials should not hold hundreds of extra world copies.
    async with grader_slots():
        program, models, _ = rubric_inputs()
        task = await asyncio.to_thread(pinned_task, view.task)
        state = await view.service_state("automationbench")
        inputs = RAMVFS()
        for name, data in [("models.json", models), ("task.json", task),
                           ("state.json", json.dumps(state).encode())]:
            await inputs.write(PathSpec("/" + name, "/", name), data)

        runtime = MontyRuntime(config={"max_memory": "512M"})
        workspace = Workspace(
            {
                "/": (RAMVFS(), MountMode.EXEC),
                "/input": (inputs, MountMode.READ),
                "/output": (RAMVFS(), MountMode.WRITE),
            },
            network=False,
            machines=[runtime],
            max_memory="512M")
        try:
            await workspace.vfs.write("/grader.py", program)
            async with asyncio.timeout(timeout_sec):
                result = await workspace.shell("python /grader.py")
            if result.exit_code:
                error = await result.stderr_str()
                raise RuntimeError(f"AutomationBench grader failed: {error}")
            details = json.loads(await workspace.vfs.read(
                "/output/reward_details.json", raw=True))
            if rubric == "reviewed":
                details = select_review(details)
            credit = details["partial_credit"]
            if not (0 <= credit <= 1 and details["task_completed_correctly"]
                    == float(credit == 1)):
                raise ValueError("Invalid AutomationBench reward")
            return dict(reward=credit, **details)
        finally:
            await workspace.close()
