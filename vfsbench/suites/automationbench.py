import asyncio
import json
from contextlib import asynccontextmanager
from functools import cache, partial
from pathlib import Path

from mirage.vfs.document.document import DocumentVFS

from ..cli.complexmcp import legacy_flag_cli, service_cli
from ..runtime import TrialEnvironment
from ..server import get_server
from ..snapshot import SNAPSHOT
from ..verifier import SuiteVerifier, grader_slots
from ._automationbench_http import provider_api, service_routes
from ._complexmcp_kit import tool_api


def api_guide(cli_format):
    query = "List or search messages in Gmail"
    url = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
    if cli_format == "flags":
        search = f'api search --query "{query}" --top-k 3'
        fetch = f"api fetch --method GET --url '{url}'"
        arguments = ("Pass query parameters with --params and a request body "
                     "with --body, each as a quoted JSON string.")
    else:
        search = f"""api search '{{"query":"{query}","top_k":3}}'"""
        fetch = f"""api fetch '{{"method":"GET","url":"{url}"}}'"""
        arguments = (
            "Pass one JSON object per command. The optional params and body "
            "fields each take a JSON-encoded string. For a write, use jq to "
            "build the argument so quotes in the data are preserved. For "
            "example, to create a Drive file, run both lines together:\n"
            """  args=$(jq -cn --arg name "Today's notes" """
            """'{method:"POST","""
            """url:"https://www.googleapis.com/drive/v3/files","""
            """body:({name:$name}|tojson)}')\n"""
            '  api fetch "$args"\n'
            'Keep "$args" double-quoted so the shell passes one argument.\n'
            "To base64url-encode text, pass it in the text field:\n"
            """  api base64-encode '{"text":"Hello"}'\n"""
            "For a multiline message saved in message.txt, let jq preserve "
            "its quotes and line endings:\n"
            '  api base64-encode "$(jq -Rs \'{text:.}\' < message.txt)"')
    return (
        "Search the API catalog for an operation by keyword. For example:\n"
        f"  {search}\n"
        "Results describe endpoints. To read or change records, use api fetch "
        "with the method and URL from the chosen result. Replace path "
        "parameters with their values. For example, to list messages in a "
        "connected Gmail account:\n"
        f"  {fetch}\n{arguments}\n"
        "For direct HTTP requests to a connected service, use the catalog "
        "host and path with the trial bearer token. For example:\n"
        '  curl -H "Authorization: Bearer $API_TOKEN" '
        "'http://www.googleapis.com/drive/v3/files'\n"
        "HTTPS clients can trust the certificate at $SSL_CERT_FILE. "
        "For a placeholder in a service hostname, use workspace.")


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
    async with grader_slots():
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
                               ("/input/state.json",
                                json.dumps(state).encode())]:
                await workspace.vfs.write(path, data)
            async with asyncio.timeout(timeout_sec):
                result = await workspace.shell("python /grader.py")
            if result.exit_code:
                error = await result.stderr_str()
                raise RuntimeError(f"AutomationBench grader failed: {error}")
            details = json.loads(await workspace.vfs.read(
                "/output/reward_details.json", raw=True))
            return dict(reward=details["partial_credit"], **details)
        finally:
            await workspace.close()


@asynccontextmanager
async def prepare(task, config, run_dir, *, run_id):

    def inputs():
        files = task.files(["workspace/tools.json", "mock/fixture.json"])
        fixture = json.loads(files["mock/fixture.json"].read_bytes())
        hosts, catalog = service_routes(
            resources_path() / "mocks/automationbench/data/endpoints.json",
            fixture)
        return (task.manifest,
                json.loads(files["workspace/tools.json"].read_bytes())[0],
                fixture, hosts, catalog)

    manifest, service, fixture, hosts, catalog = await asyncio.to_thread(inputs
                                                                         )
    cli_format = config.suite_options.get("cli_format",
                                          manifest.get("cli_format", "flags"))
    if cli_format not in {"mirage-mcp", "flags"}:
        raise ValueError(
            f"Unsupported AutomationBench CLI format: {cli_format!r}")
    make_cli = service_cli if cli_format == "mirage-mcp" else legacy_flag_cli
    guide = api_guide(cli_format)
    service["description"] += "\n\n" + guide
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
                "cwd": "/workspace"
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
    providers = provider_api(hosts, catalog, partial(dispatch, "api", "fetch"))
    async with server._run(
            run_id, settings,
            fixture=fixture), api as (invoke,
                                      address), providers as (routes, token,
                                                              certificate):
        workspace["network"] = {
            "allowed_domains": sorted({address, *routes.values()}),
            "routes": routes,
        }
        ca_path = "/etc/ssl/automationbench.pem"
        workspace["env"] = {"API_TOKEN": token, "SSL_CERT_FILE": ca_path}
        yield TrialEnvironment(
            workspace=workspace,
            python=guest,
            server=server,
            mounts={
                ca_path:
                DocumentVFS("automationbench.pem", lambda: certificate,
                            "certificate")
            },
            clis={"api": make_cli(service, invoke)},
            instructions=guide,
            state_readers={"automationbench": partial(server.state, run_id)},
            verifier=SuiteVerifier(
                partial(_grade, timeout_sec=manifest["verifier_timeout_sec"])))
