import json
from urllib.parse import quote


def tool_result(reply):
    if "error" in reply:
        raise ValueError(json.dumps(reply["error"]))
    result = reply["result"]
    text = "\n".join(part["text"] for part in result.get("content", [])
                     if part.get("type") == "text")
    try:
        data = json.loads(text)
    except ValueError:
        data = None
    failed = isinstance(data, dict) and (data.get("success") is False
                                         or data.get("status") == "error")
    if result.get("isError") or text.startswith(
            "Tool execution failed:") or failed:
        raise ValueError(text)
    return text


async def rest(gym, method, path, body=None):
    response = await gym.client.request(method,
                                        path,
                                        headers=gym.headers,
                                        body=body)
    if not response.is_success:
        raise ValueError(f"{response.status_code}: {response.text}")
    return response.json()


async def collection(gym, path):
    """A complete authenticated snapshot, when the caller can read one."""
    try:
        page = await rest(gym, "GET", path)
    except ValueError:
        return None
    if not isinstance(page, dict) or page.get(
            "@odata.nextLink") or not isinstance(page.get("value"), list):
        return None
    rows = page["value"]
    if any(not isinstance(row, dict) or not isinstance(row.get("id"), str)
           for row in rows):
        return None
    return {row["id"]: row for row in rows}


async def teams_create(gym, tool, args, mcp):
    is_tag = tool == "create_teamwork_tag"
    path = ("/teams/" + quote(str(args.get("team_id", "")), safe="") +
            "/tags/" if is_tag else "/solutions/virtualEvents/townhalls")
    # A caller may create without permission to list. In that case the MCP
    # result is authoritative and we cannot recover an ambiguous failure.
    async with gym.create_lock:
        before = await collection(gym, path)
        try:
            return await mcp()
        except ValueError as exc:
            auth_error = str(exc) == "Authentication error"
            response_error = ("VirtualEventTownhallResponse() argument "
                              "after ** must be a mapping") in str(exc)
            if before is None or not (auth_error
                                      if is_tag else response_error):
                raise
            after = await collection(gym, path)
            if after is None:
                raise
            created = [row for key, row in after.items() if key not in before]
            if len(created) == 1 and created[0].get("displayName") == args.get(
                    "displayName"):
                return json.dumps(created[0])
            if is_tag and before.keys() == after.keys():
                return await mcp()
            raise


async def call(gym, service, tool, args):

    async def mcp():
        reply = await gym.rpc("tools/call", {"name": tool, "arguments": args})
        return tool_result(reply)

    if service == "gym-email-mcp" and tool == "create_filter":
        # The authenticated REST endpoint implements sparse criteria. The MCP
        # wrapper erroneously requires both sender and recipient.
        user = args.get("userId")
        if not isinstance(user, str) or (user != "me" and "@" not in user):
            raise ValueError("Expected userId to be me or an email address")
        if set(args) != {"userId", "criteria", "action"} or not all(
                isinstance(args[k], dict) for k in ("criteria", "action")):
            raise ValueError("Expected userId, criteria and action")
        path = "/email/v1/users/" + quote(user, safe="") + "/settings/filters"
        return json.dumps(await
                          rest(gym, "POST", path,
                               {k: args[k]
                                for k in ("criteria", "action")}))
    if service == "gym-teams-mcp":
        if tool in {"list_channels", "update_channel_tab"}:
            try:
                return await mcp()
            except ValueError as error:
                if str(error) != "Authentication error":
                    raise
            return await mcp()
        if tool in {"create_virtual_event_townhall", "create_teamwork_tag"}:
            return await teams_create(gym, tool, args, mcp)
    return await mcp()
