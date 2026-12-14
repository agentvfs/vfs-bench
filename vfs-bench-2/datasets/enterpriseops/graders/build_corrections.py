import argparse
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[3]))
from scripts.datasets.enterpriseops.corrections import \
    corrected_verifiers  # noqa: E402


def build():
    tasks = json.loads((HERE / "manifest.json").read_bytes())["tasks"]
    corrections = {}
    for task, definition in tasks.items():
        source = HERE.parent / task / "workspace/verifier/verifiers.json"
        data = source.read_bytes()
        if hashlib.sha256(
                data).hexdigest() != definition["files"]["verifiers.json"]:
            raise ValueError(f"Unexpected upstream verifier for {task}")
        checks = corrected_verifiers(task, json.loads(data))
        if checks is None:
            continue
        # Reuse upstream rows when only a comparison changes. Additional
        # queries precede the independently reviewed outcome checks.
        queries = list(definition["native_state"]["sn-csm-server"]["queries"])
        start = len(queries)
        rows = []
        for check in checks:
            config = check["validation_config"]
            if (check["verifier_type"] != "database_state"
                    or check["gym_name"] != "sn-csm-server"
                    or config["comparison_type"] != "equals"):
                raise ValueError(f"Unsupported CSM correction for {task}")
            query = config["query"]
            if query not in queries:
                queries.append(query)
            rows.append(
                dict(name=check["name"],
                     row=queries.index(query),
                     expected=config["expected_value"]))
        corrections[task] = dict(queries=queries[start:], checks=rows)
    return corrections


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    target = HERE / "corrections.json"
    data = json.dumps(build(), indent=2, ensure_ascii=False) + "\n"
    if args.check:
        if target.read_text() != data:
            raise SystemExit("EnterpriseOps CSM corrections changed")
    else:
        target.write_text(data)
