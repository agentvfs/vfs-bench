import asyncio
import json
from contextlib import asynccontextmanager
from functools import partial
from urllib.parse import urlencode

from mirage.vfs.document.document import DocumentVFS

from ..cli.complexmcp import legacy_flag_cli, service_cli
from ..environment import TrialEnvironment
from ..server import get_server
from ..verifier import SuiteVerifier
from ._automationbench_grading import grade, resources_path
from ._automationbench_http import provider_api, service_routes
from ._complexmcp_kit import tool_api


def api_guide(cli_format, connected):
    """Show a read on a connected service without using task records."""
    params = {}
    if "gmail" in connected:
        query = "List or search messages in Gmail"
        url = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
    elif "google_drive" in connected:
        query = "List files in Google Drive"
        url = "https://www.googleapis.com/drive/v3/files"
    elif "salesforce" in connected:
        query = "Salesforce SOQL query"
        url = "https://yourinstance.salesforce.com/services/data/v61.0/query"
        params = {"q": "SELECT Id FROM Account LIMIT 1"}
    else:
        query = "List available records"
        url = None

    if cli_format == "flags":
        search = f'api search --query "{query}" --top-k 3'
        fetch = f"api fetch --method GET --url '{url}'"
        if params:
            fetch += f" --params '{json.dumps(params)}'"
        arguments = ("Pass query parameters with --params and a request body "
                     "with --body, each as a quoted JSON string.")
    else:
        search = f"""api search '{{"query":"{query}","top_k":3}}'"""
        request = {"method": "GET", "url": url}
        if params:
            request["params"] = json.dumps(params)
        fetch = f"api fetch '{json.dumps(request, separators=(',', ':'))}'"
        arguments = (
            "Pass one JSON object per command. The optional params and body "
            "fields each take a JSON-encoded string. For a write, use jq to "
            "build the argument so quotes in the data are preserved.")
        if "google_drive" in connected:
            arguments += (
                " To create a Drive file, run both lines together.\n"
                """  args=$(jq -cn --arg name "Today's notes" """
                """'{method:"POST","""
                """url:"https://www.googleapis.com/drive/v3/files","""
                """body:({name:$name}|tojson)}')\n"""
                '  api fetch "$args"\n'
                'Keep "$args" double-quoted so the shell passes one argument.')
        arguments += (
            "\nTo base64url-encode text, pass it in the text field.\n"
            """  api base64-encode '{"text":"Hello"}'\n"""
            "For a multiline message saved in message.txt, let jq preserve "
            "its quotes and line endings.\n"
            '  api base64-encode "$(jq -Rs \'{text:.}\' < message.txt)"')
    guide = (
        "Search the API catalog for an operation by keyword.\n"
        f"  {search}\n"
        "The catalog includes services outside this workspace. To read or "
        "change records, use api fetch with the method and URL from the "
        "chosen result. Replace path parameters with their values.\n")
    if url:
        guide += f"  {fetch}\n"
    guide += (f"{arguments}\nFor direct HTTP requests to a connected service, "
              "use the catalog host and path with the trial bearer token.\n")
    if url:
        http_url = url.replace("https://", "http://")
        if params:
            http_url += "?" + urlencode(params)
        guide += ('  curl -H "Authorization: Bearer $API_TOKEN" '
                  f"'{http_url}'\n")
    return (guide + "HTTPS clients can trust the certificate at "
            "$SSL_CERT_FILE. Replace a placeholder in braces in a hostname "
            "with workspace. Use other hostnames exactly as listed.")


@asynccontextmanager
async def prepare(task, config, run_dir, *, run_id):

    rubric = config.suite_options.get("rubric", "upstream")
    if rubric not in {"upstream", "reviewed"}:
        raise ValueError(f"Unsupported AutomationBench rubric {rubric!r}")

    def inputs():
        files = task.files(["workspace/tools.json", "mock/fixture.json"])
        fixture = json.loads(files["mock/fixture.json"].read_bytes())
        connected, catalog = service_routes(
            resources_path() / "mocks/automationbench/data/endpoints.json",
            fixture)
        return (task.manifest,
                json.loads(files["workspace/tools.json"].read_bytes())[0],
                fixture, connected, catalog)

    manifest, service, fixture, connected, catalog = await asyncio.to_thread(
        inputs)
    cli_format = config.suite_options.get("cli_format",
                                          manifest.get("cli_format", "flags"))
    if cli_format not in {"mirage-mcp", "flags"}:
        raise ValueError(
            f"Unsupported AutomationBench CLI format: {cli_format!r}")
    make_cli = service_cli if cli_format == "mirage-mcp" else legacy_flag_cli
    hosts = set().union(*connected.values())
    guide = api_guide(cli_format, connected)
    service["description"] += "\n\n" + guide
    calls = {tool["name"]: tool["call"] for tool in service["tools"]}
    # Match the API defaults for top_k and the nullable params and body.
    for tool in service["tools"]:
        schema = tool["parameters"]
        schema["required"] = [
            k for k in schema["required"]
            if "default" not in schema["properties"][k] and not any(
                t.get("type") == "null"
                for t in schema["properties"][k].get("anyOf", []))
        ]
    server = await get_server(config.server_url)
    settings = dict(suite="automationbench",
                    task=task.id,
                    tools={"api": list(calls.values())})

    async def dispatch(service, tool, args):
        return await server.call(run_id, service, calls[tool], args)

    guest = config.requests_guest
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
            skill_guide=guide,
            state_readers={"automationbench": partial(server.state, run_id)},
            verifier=SuiteVerifier(
                partial(grade,
                        timeout_sec=manifest["verifier_timeout_sec"],
                        rubric=rubric)))
