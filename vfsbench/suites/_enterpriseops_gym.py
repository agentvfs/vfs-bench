import asyncio
import json
import secrets
import zipfile
from contextlib import AsyncExitStack, asynccontextmanager
from functools import cache, partial
from pathlib import Path

import httpx

from ..cli.complexmcp import service_cli
from ..runtime import TrialEnvironment
from ..verifier import SuiteVerifier, grader_slots
from ._complexmcp_kit import tool_api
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
                tools.append(
                    dict(name=t["name"],
                         description=t.get("description", ""),
                         parameters=schema))
            catalog.append(
                dict(name=name, description=f"{name} tools", tools=tools))
            fixtures[name] = (cfg["context"],
                              seeds.read(cfg["seed_database_file"]).decode())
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


def passed(actual, check):
    expected = check.get("expected_value")
    try:
        match check.get("comparison_type", "equals"):
            case "equals":
                return actual == expected
            case "greater_than":
                return actual > expected
            case "less_than":
                return actual < expected
            case "contains":
                return expected in str(actual)
    except TypeError:
        return False
    return False


class Gym:

    def __init__(self, client, database, headers):
        self.client = client
        self.database = database
        self.headers = {**headers, "x-database-id": database}
        self.request_id = 0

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
conn.request("POST", request["path"], json.dumps(request["body"]),
             request["headers"])
reply = conn.getresponse()
print(json.dumps([reply.status, reply.getheaders(), reply.read().decode()]))
"""


class LocalHTTP:

    def __init__(self, container, port):
        self.container = container
        self.port = port

    async def post(self, path, *, body, headers=None):
        request = dict(port=self.port,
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
                              request=httpx.Request("POST",
                                                    "http://localhost" + path))


@asynccontextmanager
async def simulator(name, *, offline):
    spec = specification(name)
    container = "vfsbench-gym-" + secrets.token_hex(10)
    port = spec["container_port"]
    async with AsyncExitStack() as stack:
        stack.push_async_callback(docker,
                                  "rm",
                                  "-fv",
                                  container,
                                  missing_ok=True)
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


def corrected_checks(task_id, original):
    # These two hybrid rows assign ITSM checks to a different simulator.
    reroute = {
        "task_20251222_113047_572_64a4ebb9_cd2083a8": (0, ),
        "task_20251222_120551_813_1628b966_8e21a82f": (0, 2)
    }
    if task_id in reroute:
        return [{
            **v, "gym_name": "gym-itsm-mcp"
        } if i in reroute[task_id] else v for i, v in enumerate(original)]
    if task_id == "task_20251212_172511_458_e6427839_47076c15":
        # The upstream repository's revised ITSM case contains the first two
        # checks. The Hub row repeats them four times, with a nonexistent
        # incident_sla column in its final copy.
        return original[:2]
    return original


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


def score(states, checks, default, *, upstream=False):
    results = {}
    for i, verifier in enumerate(checks):
        check = verifier["validation_config"]
        value = states[verifier.get("gym_name") or default][check["query"]]
        label = verifier.get("name") or f"verifier_{i+1}"
        if "error" in value and not upstream:
            raise RuntimeError(
                f"EnterpriseOps verifier {label}: {value['error']}")
        results[label] = "value" in value and passed(value["value"], check)
    return dict(reward=int(bool(results) and all(results.values())),
                checks=results,
                verifiers=len(results),
                verifiers_passed=sum(results.values()))


async def grade(view, *, checks, original, default):
    async with grader_slots(), asyncio.timeout(
            view.task.manifest["verifier_timeout_sec"]):
        states = {
            name: await view.service_state(name)
            for name in view.services
        }
    result = score(states, checks, default)
    if checks is not original:
        prior = score(states, original, default, upstream=True)
        result.update(upstream_reward=prior["reward"],
                      upstream_checks=prior["checks"])
    return result


@asynccontextmanager
async def prepare(task, config, run_dir, *, run_id):
    catalog, fixtures, original = await asyncio.to_thread(inputs, task)
    checks = corrected_checks(task.id, original)
    default = next(iter(fixtures))
    async with AsyncExitStack() as stack:
        gyms = {}
        readers = {}
        for name, (context, sql) in fixtures.items():
            client = await stack.enter_async_context(
                simulator(name, offline=task._dataset.local_files_only))
            gyms[name] = await seed(client, context, sql)
            queries = dict.fromkeys(v["validation_config"]["query"]
                                    for v in [*checks, *original]
                                    if (v.get("gym_name") or default) == name)
            readers[name] = partial(state, gyms[name], queries)

        async def dispatch(service, tool, args):
            # Identity and database selection always come from the task.
            if "database_id" in args:
                raise ValueError("database_id is managed by the trial")
            reply = await gyms[service].rpc("tools/call",
                                            dict(name=tool, arguments=args))
            result = reply.get("result", {})
            failed = "error" in reply or result.get("isError", False)
            text = (json.dumps(reply["error"])
                    if "error" in reply else "\n".join(
                        part.get("text", "")
                        for part in result.get("content", [])))
            return json.dumps(dict(failed=failed, text=text))

        invoke, address = await stack.enter_async_context(
            tool_api(dispatch, catalog))

        async def call(service, tool, args):
            result = json.loads(await invoke(service, tool, args))
            if result["failed"]:
                raise ValueError(result["text"])
            return result["text"]

        workspace = {"network": {"allowed_domains": [address]}}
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
                "Read /SKILL.md for the available service commands "
                "and /VFS.md for the virtual filesystem. Each service "
                "command accepts one JSON object."),
            verifier=SuiteVerifier(
                partial(grade,
                        checks=checks,
                        original=original,
                        default=default)))
