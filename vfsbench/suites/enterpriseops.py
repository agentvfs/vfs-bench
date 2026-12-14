import asyncio
import json
from contextlib import AsyncExitStack, asynccontextmanager
from functools import partial
from pathlib import Path

from ..cli.complexmcp import service_cli
from ..environment import TrialEnvironment
from ..server import get_server
from ..verifier import SuiteVerifier, grader_slots
from ._complexmcp_kit import tool_api
from ._complexmcp_stdio import _stdio_run

WORKER = Path(__file__).parent / "vendor/enterpriseops/worker.mjs"
SERVICE = "sn-csm-server"
GUIDE = """Use sn-csm-server to work in the task's ServiceNow instance as the
assigned user. Read /SKILL.md for the available commands and /VFS.md for
the virtual filesystem. Each service command accepts one JSON object.
Use sn-csm-server <command> --help for its arguments."""


def inputs(task):
    manifest = task.manifest
    files = task.files(["mock/seed.sql", "workspace/tools.json"])
    fixture = dict(task=task.id,
                   seed=manifest["seed_id"],
                   epoch=manifest["epoch"],
                   headers=manifest["headers"],
                   sql=files["mock/seed.sql"].read_bytes().decode())
    return fixture, json.loads(files["workspace/tools.json"].read_bytes())


async def grade(view, *, run_dir):
    state = await view.service_state(SERVICE)

    def load_verifiers():
        task = view.task
        files = {"verifiers": "verifier/verifiers.json"}
        if upstream := task.manifest.get("upstream_verifiers"):
            files["upstream_verifiers"] = upstream
        return {
            key: task.file(name).read_bytes().decode()
            for key, name in files.items()
        }

    verifiers = await asyncio.to_thread(load_verifiers)
    async with grader_slots(), asyncio.timeout(
            view.task.manifest["verifier_timeout_sec"]), _stdio_run(
                run_dir, WORKER) as worker:
        return await worker.request("grade",
                                    task=view.task.id,
                                    **verifiers,
                                    state=state)


@asynccontextmanager
async def prepare(task, config, run_dir, *, run_id):
    if task.manifest["domain"] != "csm":
        from . import _enterpriseops_gym
        async with _enterpriseops_gym.prepare(task,
                                              config,
                                              run_dir,
                                              run_id=run_id) as env:
            yield env
        return
    fixture, catalog = await asyncio.to_thread(inputs, task)
    service, = catalog
    settings = dict(
        suite="enterpriseops",
        task=task.id,
        tools={SERVICE: [tool["name"] for tool in service["tools"]]})
    server = await get_server(config.server_url)
    async with AsyncExitStack() as stack:
        client = await stack.enter_async_context(server.connection())
        await stack.enter_async_context(
            client._run(run_id, settings, fixture=fixture))

        async def dispatch(service, tool, args):
            return json.dumps(await client.call(run_id, service, tool, args))

        invoke, address = await stack.enter_async_context(
            tool_api(dispatch, catalog))

        async def call(service, tool, args):
            reply = json.loads(await invoke(service, tool, args))
            if reply["isError"]:
                raise ValueError(reply["text"])
            return reply["text"]

        workspace = {
            "system_time": fixture["epoch"],
            "network": {
                "allowed_domains": [address]
            }
        }
        guest = config.requests_guest
        if not guest:
            workspace["machines"] = {
                "python": {
                    "provider": "in_process",
                    "runtime": "monty",
                    "captures": ["@python"]
                }
            }
        date = fixture["epoch"][:10]
        yield TrialEnvironment(
            workspace=workspace,
            python=guest,
            server=server,
            clis={SERVICE: service_cli(service, call)},
            instructions=f"The workspace date is {date} (UTC).\n{GUIDE}",
            verifier=SuiteVerifier(partial(grade, run_dir=run_dir)),
            state_readers={SERVICE: partial(client.state, run_id)})
