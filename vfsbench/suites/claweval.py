import asyncio
import base64
import json
import shutil
from contextlib import AsyncExitStack, asynccontextmanager
from datetime import datetime, timedelta
from functools import partial
from pathlib import Path
from time import monotonic
from urllib.parse import urlsplit

import httpx
import yaml

from ..cli.complexmcp import legacy_flag_cli
from ..environment import TrialEnvironment
from ..verifier import SuiteVerifier, grader_slots
from ._complexmcp_kit import tool_api
from ._liveclaw_runtime import provision
from .liveclawbench import (fake_pool, get_fake, materialize, node,
                            verifier_command)

PINS = json.loads(Path(__file__).with_name("claweval_tasks.json").read_bytes())
GWS_TABLES = ["Message", "MessageLabel", "MessageHeader", "Event"]


def trajectory(view):
    if view.trace.agent is None:
        steps = []
        for i, cmd in enumerate(view.trace.commands, 1):
            call_id = f"shell-{i}"
            steps.append(
                dict(source="agent",
                     message="",
                     tool_calls=[
                         dict(tool_call_id=call_id,
                              function_name="shell",
                              arguments={"command": cmd.command})
                     ],
                     observation={
                         "results": [{
                             "source_call_id": call_id,
                             "content": cmd.stdout + cmd.stderr
                         }]
                     }))
    else:
        steps = list(view.trace.agent.get("steps", []))
    answer = view.result.final_answer if view.result else None
    if answer is not None and (not steps
                               or steps[-1].get("message") != answer):
        steps.append(dict(source="agent", message=answer))
    return {"steps": steps}


async def grade(view, *, root, definition, dispatches, epoch):
    async with grader_slots():
        audits = {
            name: await view.service_state(name)
            for name in definition["audits"]
        }
        gws = await view.service_state("gws") if definition["gws"] else {}
        files = {
            "/input/state.json":
            json.dumps(
                dict(task=view.task.id, audit=audits, gws=gws,
                     epoch=epoch)).encode(),
            "/input/trajectory.json":
            json.dumps(trajectory(view)).encode(),
            "/input/dispatches.jsonl":
            "\n".join(json.dumps(d) for d in dispatches).encode(),
        }
        if definition["gws"]:
            files["/input/gws_seed.json"] = await asyncio.to_thread(
                lambda: view.task.file("workspace/verifier/gws_seed.json"
                                       ).read_bytes())
        timeout = view.task.manifest["verifier_timeout_sec"]
        request = dict(dataset="claweval",
                       task=view.task.id,
                       states={},
                       files={
                           path: base64.b64encode(content).decode()
                           for path, content in files.items()
                       },
                       timeoutSeconds=timeout)
        command = verifier_command(root, "claweval")
        response = await node(root,
                              *command,
                              data=json.dumps(request).encode(),
                              timeout=timeout)
        result = json.loads(response)
        return {
            **result["rewards"], "reward": result["score"],
            "checks": result["checks"]
        }


@asynccontextmanager
async def prepare(task, config, run, *, run_id):
    root = await asyncio.to_thread(provision, config, task._dataset,
                                   "claweval")
    source = run / "inputs"
    await asyncio.to_thread(materialize, task, source, PINS)
    spec = yaml.safe_load((source / "workspace.yaml").read_bytes())
    public = source / "files/workspace"
    if public.exists():
        await asyncio.to_thread(shutil.copytree,
                                public,
                                run / "workspace",
                                dirs_exist_ok=True)
    definition = json.loads((root / "datasets/claweval/graders/manifest.json"
                             ).read_bytes())["tasks"][task.id]
    pool = fake_pool(root)
    dispatches = []
    async with AsyncExitStack() as stack:
        http = await stack.enter_async_context(
            httpx.AsyncClient(trust_env=False, timeout=30))
        services, routes = {}, {}
        for name, block in spec["fakes"].items():
            fixture, fake = await asyncio.to_thread(get_fake, pool, name,
                                                    task.id,
                                                    source / block["fixture"])
            service = await pool.open(fake, run_id, fixture, block["epoch"],
                                      block.get("faults"))
            stack.push_async_callback(pool.drop, service)
            services[name] = service
            routes.update(
                {port: service.address
                 for port in block.get("ports", [])})
        epoch = next(iter(spec["fakes"].values()))["epoch"]
        started = monotonic()
        clock = datetime.fromisoformat(epoch)
        readers = {}

        async def audit(endpoint):
            url = urlsplit(endpoint)
            response = await http.get(routes[url.port] + url.path)
            response.raise_for_status()
            return response.json()

        for name, endpoint in definition["audits"].items():
            readers[name] = partial(audit, endpoint)
        workspace = spec["workspace"]
        workspace["system_time"] = epoch
        if not config.requests_guest:
            workspace["machines"] = {
                "python": {
                    "provider": "in_process",
                    "runtime": "monty",
                    "captures": ["@python"]
                }
            }
        workspace["clis"] = {}
        if "gws" in services:
            google = dict(api_base=services["gws"].address,
                          access_token="gws-integ-token")
            workspace["clis"]["gws"] = dict(cli="gws",
                                            machine="in_process",
                                            config=google)
            for mount in workspace.get("mounts", {}).values():
                settings = mount["config"]
                settings.pop("accessToken", None)
                settings.pop("apiBase", None)
                settings.update(google)
            workspace["network"] = {
                "allowed_domains": [urlsplit(google["api_base"]).netloc]
            }
            readers["gws"] = partial(pool.snapshot, services["gws"],
                                     GWS_TABLES)
        custom = {}
        catalog = json.loads(
            (source / "tools.json").read_bytes()) if "tools" in spec else []
        definitions = {
            (s["name"], t["name"]): t
            for s in catalog
            for t in s["tools"]
        }

        async def dispatch(service, tool, args):
            tool = definitions[service, tool]
            endpoint = tool["endpoint"]
            url = urlsplit(endpoint["url"])
            entry = dict(
                tool_use_id=f"call_{len(dispatches)+1}",
                tool_name=tool["call"],
                endpoint_url=endpoint["url"],
                request_body=args,
                timestamp=(
                    clock +
                    timedelta(seconds=monotonic() - started)).isoformat())
            dispatches.append(entry)
            start = monotonic()
            try:
                reply = await http.request(endpoint["method"],
                                           routes[url.port] + url.path,
                                           json=args)
                status = reply.status_code
                try:
                    body = reply.json()
                except ValueError:
                    body = reply.text
            except httpx.HTTPError as exc:
                status, body = 500, str(exc)
            entry.update(response_status=status,
                         response_body=body,
                         latency_ms=(monotonic() - start) * 1000)
            text = json.dumps(body, ensure_ascii=False, indent=2)
            return json.dumps({"ok": status < 400, "text": text})

        if catalog:
            invoke, address = await stack.enter_async_context(
                tool_api(dispatch, catalog))
            workspace.setdefault("network",
                                 {}).setdefault("allowed_domains",
                                                []).append(address)

        async def call(service, name, args):
            result = json.loads(await invoke(service, name, args))
            if not result["ok"]:
                raise ValueError(result["text"])
            return result["text"]

        for service in catalog:
            custom[service["name"]] = legacy_flag_cli(service, call)
        yield TrialEnvironment(
            workspace=workspace,
            python=config.requests_guest,
            instructions=("Read /SKILL.md for available commands "
                          "and /VFS.md for the workspace layout. "
                          "Use the tools listed in the task."),
            clis=custom,
            state_readers=readers,
            verifier=SuiteVerifier(
                partial(grade,
                        root=root,
                        definition=definition,
                        dispatches=dispatches,
                        epoch=epoch)))
