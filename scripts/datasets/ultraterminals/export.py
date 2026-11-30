import argparse
import hashlib
import json
import shlex
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from release import Release  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
VENDOR = ROOT / "vfsbench/suites/vendor/ultraterminals"
INVENTORY = "2ff5c40051bbc5bbc0f764a4e9ba45b466caabda"
BUNDLES = "7e3c1fefe791bc43901d93fbd4a11d6d39d851b5"


def oracle(actions):
    lines = ["#!/bin/sh", "set -eu"]
    for action in map(json.loads, actions.splitlines()):
        command = [
            "python3", "/workspace/inputs/apps.py", action["op"],
            action["app"], action["id"],
            json.dumps(action["fields"])
        ]
        lines.append(shlex.join(command) + " > /dev/null")
    return ("\n".join(lines) + "\n").encode()


def export(inventory, bundles, check):
    release = Release(ROOT / "datasets/ultraterminals", check)
    sums = {
        path: digest
        for digest, path in (line.rstrip().split(
            maxsplit=1) for line in (bundles /
                                     "SHA256SUMS").read_text().splitlines())
    }
    client = (VENDOR / "apps.py").read_bytes()
    checker = (VENDOR / "world_check.py").read_bytes()
    for line in inventory.read_text().splitlines():
        row = json.loads(line)
        if row["pool"] != "business_automation":
            continue
        slug = row["task_id"]
        prefix = f"tasks/{slug}/"
        if row["task_revision"] != BUNDLES or row["task_path"] != prefix[:-1]:
            raise ValueError(f"Unexpected task source for {slug}")

        def read(name):
            path = prefix + name
            data = (bundles / path).read_bytes()
            if hashlib.sha256(data).hexdigest() != sums[path]:
                raise ValueError(f"Checksum mismatch: {path}")
            return data

        initial = read("environment/inputs/world.json")
        # All released tasks must use the pinned business-outcomes check.
        if not (read("environment/inputs/apps.py") == read("tests/replay.py")
                == client and read("tests/world_check.py") == checker
                and read("tests/world.json") == initial
                and json.loads(read("tests/expected.json")) == {
                    "checks": [{
                        "id": "business-outcomes",
                        "type": "custom",
                        "module": "world_check"
                    }]
                } and read("instruction.md").decode() == row["instruction"]):
            raise ValueError(
                f"Unsupported client, grader, or prompt for {slug}")
        metadata = json.loads(row["source_record_json"])
        release.task(slug,
                     slug,
                     row["instruction"],
                     catalog=dict(pool=row["pool"],
                                  family=metadata["task_kind"],
                                  source=metadata["source"]),
                     upstream_revision=BUNDLES,
                     inventory_revision=INVENTORY,
                     agent_timeout_sec=1800,
                     verifier_timeout_sec=600,
                     assets=[
                         release.asset("inputs/world.json", "input", initial),
                         release.asset("verifier/target.json", "verifier",
                                       read("tests/target.json")),
                         release.asset(
                             "solution/solve.sh", "oracle",
                             oracle(read("solution/files/actions.jsonl")))
                     ])
    if len(release.rows) != 210:
        raise ValueError(
            "Expected the pinned inventory of 210 business-automation tasks")
    release.finish()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--inventory",
        required=True,
        type=Path,
        help="data/knowledge_work.jsonl from the pinned UltraTerminals release"
    )
    parser.add_argument("--bundles",
                        required=True,
                        type=Path,
                        help="Pinned automation-adapter-envs checkout")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    export(args.inventory, args.bundles, args.check)
