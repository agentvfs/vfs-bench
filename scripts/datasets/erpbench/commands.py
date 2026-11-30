import json
import shlex


def command(step, names, task_id=None):
    tool = step["tool"]
    args = step.get("arguments", {})
    if task_id is not None and args.get("task_id") == task_id:
        args = {key: value for key, value in args.items() if key != "task_id"}
    if tool == "erpbench.get_task":
        tool = "erpbench.get_current_task"
    if tool in {"gmail.messages.get", "gmail.drafts.get"}:
        label = "INBOX" if tool == "gmail.messages.get" else "DRAFT"
        return f"cat /gmail/{label}/*/*__{args['id']}.gmail.json"
    if tool == "google_drive.files.download":
        return "cat " + shlex.quote("/drive/" +
                                    names.get(args["fileId"], args["fileId"]))
    if tool == "google_sheets.spreadsheets.values.get":
        return f"cat /sheets/owned/*__{args['spreadsheetId']}.gsheet.json"
    if tool == "slack.conversations_history":
        channel = args["channel"].lstrip("#")
        return f"cat /slack/channels/{channel}__*/*/chat.jsonl"
    service, verb = tool.split(".", 1)
    cli = "slack-tools" if service == "slack" else service.replace("_", "-")
    argv = [cli, verb.replace("_", "-")]
    if args:
        argv.append(json.dumps(args, separators=(",", ":")))
    return shlex.join(argv)
