import asyncio
import json
from contextlib import asynccontextmanager
from functools import cache, partial
from pathlib import Path

from ..cli.complexmcp import legacy_flag_cli
from ..runtime import TrialEnvironment
from ..server import get_server
from ..snapshot import SNAPSHOT
from ..verifier import SuiteVerifier
from ._complexmcp_kit import tool_api


def resources_path():
    installed = Path(__file__).parent / "vendor/automationbench"
    if installed.is_dir():
        return installed
    return Path(
        __file__).resolve().parents[2] / "vfs-bench-2/datasets/automationbench"


@cache
def _grader():
    directory = resources_path() / "graders"
    return "\n".join([
        (directory / "model_runtime.py").read_text(),
        'MODELS = json.loads(Path("/input/models.json").read_text())',
        (directory / "port.py").read_text(),
        (directory / "main.py").read_text()
    ]).encode(), (directory / "models.json").read_bytes()


async def _grade(view, *, timeout_sec):
    from mirage.runtime.python.monty.runtime import MontyRuntime
    from mirage.types import MountMode
    from mirage.vfs.ram.ram import RAMVFS
    from mirage.workspace.workspace import Workspace

    program, models = _grader()
    task = await asyncio.to_thread(
        lambda: view.task.file("verifier/task.json").read_bytes())
    state = await view.service_state("automationbench")
    runtime = MontyRuntime(config={"max_memory": "512M"})
    workspace = Workspace({"/": (RAMVFS(), MountMode.EXEC)},
                          network=False,
                          machines=[runtime],
                          max_memory="512M")
    try:
        for path in ("/input", "/output"):
            await workspace.vfs.mkdir(path)
        for path, data in [("/grader.py", program),
                           ("/input/models.json", models),
                           ("/input/task.json", task),
                           ("/input/state.json", json.dumps(state).encode())]:
            await workspace.vfs.write(path, data)
        async with asyncio.timeout(timeout_sec):
            result = await workspace.shell("python /grader.py")
        if result.exit_code:
            raise RuntimeError(
                f"AutomationBench grader failed: {await result.stderr_str()}")
        details = json.loads(await
                             workspace.vfs.read("/output/reward_details.json",
                                                raw=True))
        return dict(reward=details["partial_credit"], **details)
    finally:
        await workspace.close()


@asynccontextmanager
async def prepare(task, config, run_dir, *, run_id):

    def inputs():
        files = task.files(["workspace/tools.json", "mock/fixture.json"])
        return (task.manifest,
                json.loads(files["workspace/tools.json"].read_bytes())[0],
                json.loads(files["mock/fixture.json"].read_bytes()))

    manifest, service, fixture = await asyncio.to_thread(inputs)
    calls = {tool["name"]: tool["call"] for tool in service["tools"]}
    # The API accepts omitted nullable parameters, as in the v2 shell.
    for tool in service["tools"]:
        schema = tool["parameters"]
        schema["required"] = [
            k for k in schema["required"] if not any(
                t.get("type") == "null"
                for t in schema["properties"][k].get("anyOf", []))
        ]
    server = await get_server(config.server_url)
    settings = dict(suite="automationbench",
                    task=task.id,
                    tools={"api": list(calls.values())})

    async def dispatch(service, tool, args):
        return await server.call(run_id, service, calls[tool], args)

    guest = bool(config.python_packages) or config.snapshot != SNAPSHOT
    workspace = {
        "system_time": manifest["system_time"],
        "profiles": {
            "default": {
                "cwd": "/workspace",
                "commands": {
                    name: {
                        "decision": "deny",
                        "reason":
                        "Use the api CLI to reach the simulated services"
                    }
                    for name in ("curl", "wget")
                },
            }
        }
    }
    if not guest:
        workspace["machines"] = {
            "python": {
                "provider": "in_process",
                "runtime": "monty",
                "captures": ["@python"]
            }
        }
    api = tool_api(dispatch, [service])
    async with server._run(run_id, settings,
                           fixture=fixture), api as (invoke, address):
        workspace["network"] = {"allowed_domains": [address]}
        yield TrialEnvironment(
            workspace=workspace,
            python=guest,
            server=server,
            clis={"api": legacy_flag_cli(service, invoke)},
            instructions=("Use api search, api fetch and api base64-encode. "
                          "See /SKILL.md for their flags."),
            state_readers={"automationbench": partial(server.state, run_id)},
            verifier=SuiteVerifier(
                partial(_grade, timeout_sec=manifest["verifier_timeout_sec"])))
