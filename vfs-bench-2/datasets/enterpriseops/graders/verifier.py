import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
MANIFEST = HERE / "manifest.json"


def definitions() -> dict:
    if not MANIFEST.is_file():
        return {}
    tasks = json.loads(MANIFEST.read_bytes())["tasks"]
    corrections = json.loads((HERE / "corrections.json").read_bytes())
    for task, correction in corrections.items():
        queries = tasks[task]["native_state"]["sn-csm-server"]["queries"]
        queries.extend(correction["queries"])
    outcomes = json.loads((HERE / "outcomes.json").read_bytes())
    for task, checks in outcomes.items():
        queries = tasks[task]["native_state"]["sn-csm-server"]["queries"]
        queries.extend(check["query"] for check in checks)
    return tasks
