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
from ._automationbench_grading import (check_pin, grade, resources_path,
                                       rubric_inputs)
from ._automationbench_http import provider_api, service_routes
from ._complexmcp_kit import tool_api


def api_guide(cli_format, connected):
    params = {}
    if "gmail" in connected:
        query = "List or search messages in Gmail"
        url = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
        params = {"maxResults": 3}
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
        clock = "api get-current-time"
        search = f'api search --query "{query}" --top-k 3'
        fetch = f"api fetch --method GET --url '{url}'"
        if params:
            fetch += f" --params '{json.dumps(params)}'"
        arguments = (
            "Pass a quoted JSON object to --params or --body. Use a JSON "
            "array for --body when the endpoint requests one.\n"
            "To base64url-encode text, use the text option.\n"
            "  api base64-encode --text Hello")
    else:
        clock = "api get-current-time '{}'"
        search = f"""api search '{{"query":"{query}","top_k":3}}'"""
        request = {"method": "GET", "url": url}
        if params:
            request["params"] = params
        fetch = f"api fetch '{json.dumps(request, separators=(',', ':'))}'"
        arguments = (
            "Pass one JSON object per command. Use nested JSON objects for "
            "params and body. Use an array for body when the endpoint "
            "requests one.")
        if "google_drive" in connected:
            arguments += (
                " To create a Drive file, run both lines together.\n"
                """  args=$(jq -cn --arg name "Today's notes" """
                """'{method:"POST","""
                """url:"https://www.googleapis.com/drive/v3/files","""
                """body:{name:$name}}')\n"""
                '  api fetch "$args"\n'
                'Keep "$args" double-quoted so the shell passes one argument.')
        arguments += (
            "\nTo base64url-encode text, pass it in the text field.\n"
            """  api base64-encode '{"text":"Hello"}'\n"""
            "For a multiline message saved in message.txt, let jq preserve "
            "its quotes and line endings.\n"
            '  api base64-encode "$(jq -Rs \'{text:.}\' < message.txt)"')
    guide = (
        "Check the current UTC time shared by all connected services.\n"
        f"  {clock}\n"
        "Search the API catalog for an operation by keyword.\n"
        f"  {search}\n"
        "The catalog includes services outside this workspace. To read or "
        "change records, use api fetch with the method and URL from the "
        "chosen result. Replace path parameters with their values. "
        "Use request.query_params and request.body for the input schemas.\n")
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

    rubric = config.suite_options.get("rubric", "audited")
    if rubric not in {"audited", "upstream"}:
        raise ValueError(f"Unsupported AutomationBench rubric {rubric!r}")

    def inputs():
        pins = rubric_inputs().get(task.id)
        if not pins:
            raise ValueError(
                f"Unregistered AutomationBench 1.5 task {task.id}")
        files = task.files(list(pins["inputs"]))
        data = {key: files[key].read_bytes() for key in pins["inputs"]}
        for key, expected in pins["inputs"].items():
            check_pin(key, data[key], expected)
        fixture = json.loads(data["mock/fixture.json"])
        connected, catalog = service_routes(
            resources_path() / "graders/routes.json", fixture)
        return (task.manifest, json.loads(data["workspace/tools.json"])[0],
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
                        rubric=rubric,
                        server=server,
                        run_id=run_id)))
