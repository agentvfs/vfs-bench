import asyncio
import base64
import json
import secrets
import time
from contextlib import AsyncExitStack, asynccontextmanager
from functools import partial
from pathlib import Path
from string import Template

import yaml
from aiohttp import web

from ..cli.complexmcp import service_cli
from ..environment import TrialEnvironment
from ..server import get_server
from ..verifier import SuiteVerifier, grader_slots
from ._complexmcp_kit import tool_api
from ._complexmcp_stdio import _stdio_run
from ._erpbench_reads import EvidenceWorkspace, ReadEvidence

WORKER = Path(__file__).parent / "vendor/erpbench/worker.mjs"
GUIDE = """Read messages and drafts in /gmail, files in /drive, registers in
/sheets, and channel history in /slack. Use the service CLIs to search and
write, then read back changes. Run erpbench get-current-task for the answer
schema, decision options, and register and handoff requirements. The workspace
supplies the task ID. For command arguments, see the tool's help, for example:
  oracle-fusion sales-orders.list --help
Record your decision and submit the structured answer with erpbench.
Read /SKILL.md for commands and /VFS.md for the virtual filesystem layout."""


@asynccontextmanager
async def mount_api(server, run_id, evidence):
    token = secrets.token_hex(32)

    async def read(request):
        if request.headers.get("Authorization") != f"Bearer {token}":
            raise web.HTTPForbidden()
        reply = await server.call(
            run_id, "mount", "read", {
                "method": request.method,
                "observedAt": time.time_ns() // 1_000_000,
                "path": request.raw_path,
                "headers": {
                    "range": request.headers.get("Range", "")
                }
            })
        if reply["status"] < 400:
            evidence.receive(request.headers.get("X-VFSBench-Read"),
                             reply["reads"])
        return web.Response(status=reply["status"],
                            headers=reply["headers"],
                            body=base64.b64decode(reply["body"]))

    app = web.Application()
    app.router.add_get("/{path:.*}", read)
    runner = web.AppRunner(app, access_log=None)
    await runner.setup()
    try:
        await web.TCPSite(runner, "127.0.0.1", 0).start()
        yield f"http://127.0.0.1:{runner.addresses[0][1]}", token
    finally:
        await runner.cleanup()


async def grade(view, *, run_dir, evidence):
    state = await view.service_state("erpbench")
    task = await asyncio.to_thread(
        lambda: view.task.file("verifier/task.json").read_text())
    async with grader_slots(), asyncio.timeout(
            view.task.manifest["verifier_timeout_sec"]), _stdio_run(
                run_dir, WORKER) as verifier:
        result = await verifier.request("grade",
                                        state={
                                            key: json.dumps(value)
                                            for key, value in state.items()
                                        },
                                        task=task,
                                        visibleReads=evidence.visible(
                                            view.trace.agent))
    return dict(reward=result["score"],
                checks=result["checks"],
                **result["artifacts"]["submission.json"])


@asynccontextmanager
async def prepare(task, config, run_dir, *, run_id):

    def inputs():
        paths = task.files(["mock/fixture.json", "workspace/tools.json"])
        return paths["mock/fixture.json"].read_text(), json.loads(
            paths["workspace/tools.json"].read_bytes())

    fixture, services = await asyncio.to_thread(inputs)
    calls = {}
    scoped_tools = set()
    for service in services:
        mapping = calls[service["name"]] = {}
        for tool in service["tools"]:
            if tool["call"] == "erpbench.get_task":
                tool["name"] = "get_current_task"
            schema = tool["parameters"]
            if "task_id" in schema["properties"]:
                scoped_tools.add(tool["call"])
                del schema["properties"]["task_id"]
                schema["required"] = [
                    key for key in schema.get("required", [])
                    if key != "task_id"
                ]
            mapping[tool["name"]] = tool["call"]
        if service["name"] == "erpbench":
            service["description"] += "\n\n" + GUIDE
    tools = {name: list(mapping.values()) for name, mapping in calls.items()}
    tools["mount"] = ["read"]
    server = await get_server(config.server_url)

    async def dispatch(service, tool, args):
        upstream = calls[service][tool]
        if upstream in scoped_tools:
            if args.get("task_id", task.id) != task.id:
                return json.dumps(
                    {"error": "Task ID differs from the active task"})
            args = {**args, "task_id": task.id}
        return await connection.call(run_id, service, upstream, args)

    evidence = ReadEvidence()
    settings = dict(suite="erpbench", task=task.id, tools=tools)
    async with AsyncExitStack() as stack:
        connection = await stack.enter_async_context(server.connection())
        await stack.enter_async_context(
            connection._run(run_id, settings, fixture=fixture))
        base, token = await stack.enter_async_context(
            mount_api(connection, run_id, evidence))
        invoke, address = await stack.enter_async_context(
            tool_api(dispatch, services))

        async def call(service, name, args):
            text = await invoke(service, name, args)
            result = json.loads(text)
            if "error" in result:
                raise ValueError(result["error"])
            return text

        template = Template(Path(__file__).with_suffix(".yaml").read_text())
        workspace = yaml.safe_load(
            template.substitute(mount_address=base.removeprefix("http://"),
                                tool_address=address,
                                token=token))
        guest = config.requests_guest
        if guest:
            del workspace["machines"]
        yield TrialEnvironment(
            workspace=workspace,
            workspace_factory=partial(EvidenceWorkspace, evidence),
            python=guest,
            server=server,
            clis={s["name"]: service_cli(s, call)
                  for s in services},
            install=evidence.install,
            instructions=GUIDE,
            state_readers={"erpbench": partial(server.state, run_id)},
            verifier=SuiteVerifier(
                partial(grade, run_dir=run_dir, evidence=evidence)))
