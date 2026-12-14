import asyncio
import json
import secrets
import zipfile
from contextlib import AsyncExitStack, asynccontextmanager
from datetime import UTC, datetime
from functools import cache, partial
from pathlib import Path

import httpx

from ..cli.complexmcp import service_cli
from ..environment import TrialEnvironment
from ..verifier import SuiteVerifier, grader_slots
from . import _enterpriseops_clock as time_mock
from . import _enterpriseops_tools
from ._complexmcp_kit import tool_api
from ._enterpriseops_grading import corrected_checks, score
from ._woocommerce_store import docker

VENDOR = Path(__file__).parent / "vendor/enterpriseops"
PINS = json.loads((VENDOR / "sources.json").read_bytes())


@cache
def specification(name):
    if name not in {
            "gym-calendar", "gym-email-mcp", "gym-google-drive-mcp",
            "gym-itsm-mcp", "gym-teams-mcp", "sn-hr-internal", "sn-csm-server"
    }:
        raise ValueError(f"Unknown EnterpriseOps simulator {name!r}")
    tools = VENDOR / "tools"
    if not tools.is_dir():
        tools = Path(__file__).resolve(
        ).parents[2] / "vfs-bench-2/datasets/enterpriseops/tools"
    return json.loads((tools / (name + ".json")).read_bytes())


def inputs(task):
    try:
        import pyarrow.parquet as pq
    except ImportError as exc:
        raise RuntimeError(
            "Install vfsbench[enterpriseops] to load simulator fixtures"
        ) from exc
    domain = task.manifest["domain"]
    for name, digest in (("mock/tasks.parquet", PINS["domains"][domain]),
                         ("mock/seeds.zip", PINS["seeds"])):
        if task._bindings[name][1]["sha256"] != digest:
            raise ValueError(
                f"Unexpected EnterpriseOps source for {task.id}: {name}")
    rows = pq.read_table(task.file("mock/tasks.parquet"),
                         filters=[("task_id", "=", task.id)],
                         columns=[
                             "gym_servers_config", "selected_tools",
                             "restricted_tools", "verifiers"
                         ]).to_pylist()
    row, = rows
    configs = json.loads(row["gym_servers_config"])
    selected = set(row["selected_tools"]) - set(row["restricted_tools"] or ())
    catalog, fixtures = [], {}
    with zipfile.ZipFile(task.file("mock/seeds.zip")) as seeds:
        for cfg in configs:
            name = cfg["mcp_server_name"]
            spec = specification(name)
            tools = []
            for t in spec["tools"]:
                if t["name"] not in selected:
                    continue
                # Upstream keeps the first service for each tool name.
                selected.remove(t["name"])
                schema = dict(t["inputSchema"])
                schema["properties"] = {
                    k: v
                    for k, v in schema.get("properties", {}).items()
                    if k != "database_id"
                }
                if "required" in schema:
                    schema["required"] = [
                        k for k in schema["required"] if k != "database_id"
                    ]
                if name == "gym-email-mcp" and t["name"] == "create_filter":
                    criteria = dict(schema["properties"]["criteria"])
                    criteria.pop("required", None)
                    schema["properties"]["criteria"] = criteria
                tools.append(
                    dict(name=t["name"],
                         description=t.get("description", ""),
                         parameters=schema))
            catalog.append(
                dict(name=name, description=f"{name} tools", tools=tools))
            seed_path = cfg["seed_database_file"]
            if (task.id == "task_20251217_030654_663_99ba2325_f931fd42"
                    and name == "gym-itsm-mcp"):
                # The assigned seed has a different principal and KB.
                seed_path = str(
                    Path(seed_path).with_name(
                        "db_1765301900121_3mwjj54xy.sql"))
            fixtures[name] = (cfg["context"], seeds.read(seed_path).decode())
    return catalog, fixtures, json.loads(row["verifiers"])


def extracted(reply):
    # Upstream VerifierEngine._extract_value_from_sql_result.
    if not isinstance(reply, dict):
        return reply
    for key in ("data", "rows"):
        if key in reply:
            rows = reply[key]
            if isinstance(rows, list) and len(rows) == 1:
                row = rows[0]
                if isinstance(row, dict) and len(row) == 1:
                    return next(iter(row.values()))
                if key == "rows" and isinstance(row, list) and len(row) == 1:
                    return row[0]
                return row
            return rows
    if "content" in reply:
        content = reply["content"]
        if isinstance(content, list):
            for item in content:
                if isinstance(item, dict) and item.get("type") == "text":
                    return item.get("text", reply)
        return content
    return reply.get("result", reply)


class Gym:

    def __init__(self, client, database, headers):
        self.client = client
        self.database = database
        self.headers = {**headers, "x-database-id": database}
        self.request_id = 0
        self.create_lock = asyncio.Lock()

    async def rpc(self, method, params):
        self.request_id += 1
        payload = dict(jsonrpc="2.0", method=method, params=params)
        if not method.startswith("notifications/"):
            payload["id"] = self.request_id
        reply = await self.client.post("/mcp",
                                       headers=self.headers,
                                       body=payload)
        reply.raise_for_status()
        if session := reply.headers.get("mcp-session-id"):
            self.headers["mcp-session-id"] = session
        if "id" not in payload:
            return {}
        return reply.json()

    async def sql(self, query):
        reply = await self.client.post("/api/sql-runner",
                                       headers=self.headers,
                                       body=dict(database_id=self.database,
                                                 query=query))
        reply.raise_for_status()
        data = reply.json()
        if data.get("error") or data.get("success") is False:
            raise RuntimeError(
                f"EnterpriseOps SQL runner failed: {data.get('error')}")
        return extracted(data)


# The upstream images include CPython. Keep their network namespace private
# and pass request bodies and fixture identity through stdin.
HTTP_REQUEST = """
import http.client, json, sys
request = json.load(sys.stdin)
conn = http.client.HTTPConnection("127.0.0.1", request["port"], timeout=120)
body = request["body"]
if body is not None:
    body = json.dumps(body)
conn.request(request["method"], request["path"], body, request["headers"])
reply = conn.getresponse()
print(json.dumps([reply.status, reply.getheaders(), reply.read().decode()]))
"""


class LocalHTTP:

    def __init__(self, container, port):
        self.container = container
        self.port = port

    async def post(self, path, *, body, headers=None):
        return await self.request("POST", path, headers=headers, body=body)

    async def request(self, method, path, *, headers=None, body=None):
        request = dict(method=method,
                       port=self.port,
                       path=path,
                       body=body,
                       headers={
                           "Content-Type": "application/json",
                           "Accept": "application/json, text/event-stream",
                           **(headers or {})
                       })
        _, raw = await docker("exec",
                              "-i",
                              self.container,
                              "python3",
                              "-c",
                              HTTP_REQUEST,
                              stdin=json.dumps(request).encode())
        status, headers, body = json.loads(raw)
        return httpx.Response(status,
                              headers=headers,
                              text=body,
                              request=httpx.Request(method,
                                                    "http://localhost" + path))


@asynccontextmanager
async def simulator(name, *, offline, clock=None, clock_package=None):
    spec = specification(name)
    container = "vfsbench-gym-" + secrets.token_hex(10)
    port = spec["container_port"]
    async with AsyncExitStack() as stack:
        stack.push_async_callback(docker,
                                  "rm",
                                  "-fv",
                                  container,
                                  missing_ok=True)
        if clock is not None:
            await time_mock.launch(container,
                                   spec["image"],
                                   offline,
                                   clock,
                                   clock_package,
                                   email=name == "gym-email-mcp")
        else:
            await docker("run", "--detach",
                         "--pull=never" if offline else "--pull=missing",
                         "--platform", "linux/amd64", "--network", "none",
                         "--name", container, spec["image"])
        async with asyncio.timeout(80):
            while (await docker("exec",
                                container,
                                "curl",
                                "-s",
                                "-o",
                                "/dev/null",
                                "--max-time",
                                "2",
                                f"http://127.0.0.1:{port}/",
                                check=False))[0]:
                await asyncio.sleep(0.25)
        yield LocalHTTP(container, port)


async def seed(client, context, sql):
    database = "db_" + secrets.token_hex(12)
    headers = {}
    for key, value in context.items():
        key = key.strip().lower().replace("_", "-")
        headers[key if key.startswith("x-") else "x-" +
                key] = str(value).strip()
    reply = await client.post("/api/seed-database",
                              body=dict(database_id=database,
                                        name=database,
                                        description="VFS-Bench trial",
                                        sql_content=sql))
    reply.raise_for_status()
    gym = Gym(client, database, headers)
    initialized = await gym.rpc(
        "initialize",
        dict(protocolVersion="2024-11-05",
             capabilities={"tools": {}},
             clientInfo={
                 "name": "vfsbench",
                 "version": "1"
             }))
    if "result" not in initialized:
        raise RuntimeError(
            f"EnterpriseOps initialization failed: {initialized.get('error')}")
    await gym.rpc("notifications/initialized", {})
    return gym


async def state(gym, queries):
    result = {}
    for query in queries:
        try:
            result[query] = {"value": await gym.sql(query)}
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code != 400:
                raise
            result[query] = {"error": exc.response.text}
    return result


async def grade(view, *, checks, original, default, initial):
    async with grader_slots(), asyncio.timeout(
            view.task.manifest["verifier_timeout_sec"]):
        states = {
            name: await view.service_state(name)
            for name in view.services
        }
    result = score(states, checks, default)
    result["initially_passing_checks"] = sorted(initial)
    result["newly_passing_checks"] = [
        k for k, v in result["checks"].items() if v and k not in initial
    ]
    prior = score(states, original, default, upstream=True)
    if checks is not original or prior["checks"] != result["checks"] or any(
            isinstance(v["validation_config"].get("expected_value"), str)
            and v["validation_config"]["expected_value"].isdecimal()
            for v in checks):
        result.update(upstream_reward=prior["reward"],
                      upstream_checks=prior["checks"])
    return result


@asynccontextmanager
async def prepare(task, config, run_dir, *, run_id):
    catalog, fixtures, original = await asyncio.to_thread(inputs, task)
    checks = corrected_checks(task.id, original)
    default = next(iter(fixtures))
    clock = time_mock.scenario_clock(task.id)
    clock_package = await asyncio.to_thread(task._dataset._source_file,
                                            time_mock.LIBFAKETIME)
    async with AsyncExitStack() as stack:
        gyms = {}
        readers = {}
        for name, (context, sql) in fixtures.items():
            client = await stack.enter_async_context(
                simulator(name,
                          offline=task._dataset.local_files_only,
                          clock=clock,
                          clock_package=clock_package))
            gyms[name] = await seed(client, context, sql)
            if (task.id == "task_20251205_032409_945_0a0bf089_61f5be29"
                    and name == "gym-calendar"):
                gym = gyms[name]
                token = await gym.sql("SELECT static_token FROM users "
                                      "WHERE user_id = 'bob_developer'")
                if not isinstance(token, str) or not token:
                    raise ValueError("Missing seeded Calendar principal")
                gym.headers["x-access-token"] = token
            queries = dict.fromkeys(v["validation_config"]["query"]
                                    for v in [*checks, *original]
                                    if (v.get("gym_name") or default) == name)
            readers[name] = partial(state, gyms[name], queries)

        starting = {name: await reader() for name, reader in readers.items()}
        initial = {
            key
            for key, ok in score(starting, checks, default)["checks"].items()
            if ok
        }

        async def dispatch(service, tool, args):
            # Identity and database selection always come from the task.
            if "database_id" in args:
                raise ValueError("database_id is managed by the trial")
            try:
                text = await _enterpriseops_tools.call(gyms[service], service,
                                                       tool, args)
            except ValueError as exc:
                return json.dumps(dict(failed=True, text=str(exc)))
            return json.dumps(dict(failed=False, text=text))

        invoke, address = await stack.enter_async_context(
            tool_api(dispatch, catalog))

        async def call(service, tool, args):
            result = json.loads(await invoke(service, tool, args))
            if result["failed"]:
                raise ValueError(result["text"])
            return result["text"]

        instant = datetime.fromtimestamp(
            clock.now(), UTC).isoformat(timespec="milliseconds")
        workspace = {
            "system_time": instant,
            "network": {
                "allowed_domains": [address]
            }
        }
        guest = config.requests_guest
        if not guest:
            workspace["machines"] = {
                "python":
                dict(provider="in_process",
                     runtime="monty",
                     captures=["@python"])
            }
        yield TrialEnvironment(
            workspace=workspace,
            python=guest,
            state_readers=readers,
            clis={s["name"]: service_cli(s, call)
                  for s in catalog},
            instructions=(
                f"The workspace date is {instant[:10]} (UTC).\n"
                "Read /SKILL.md for the available service commands "
                "and /VFS.md for the virtual filesystem. Each service "
                "command accepts one JSON object."),
            verifier=SuiteVerifier(
                partial(grade,
                        checks=checks,
                        original=original,
                        default=default,
                        initial=initial)))
