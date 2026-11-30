import argparse
import hashlib
import json
import shlex
import sys
import tomllib
from collections import defaultdict
from pathlib import Path
from urllib.parse import quote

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


HUB = "https://huggingface.co/datasets/harness-hub/automation-adapter-envs"
PINS = VENDOR / "knowledge-graders.json"


def business(release, read):
    client = (VENDOR / "apps.py").read_bytes()
    checker = (VENDOR / "world_check.py").read_bytes()
    initial = read("environment/inputs/world.json")
    # All released tasks must use the pinned business-outcomes check.
    if not (read("environment/inputs/apps.py") == read("tests/replay.py") ==
            client and read("tests/world_check.py") == checker
            and read("tests/world.json") == initial
            and json.loads(read("tests/expected.json")) == {
                "checks": [{
                    "id": "business-outcomes",
                    "type": "custom",
                    "module": "world_check"
                }]
            }):
        raise ValueError("Unsupported business client or grader")
    return [
        release.asset("inputs/world.json", "input", initial),
        release.asset("verifier/target.json", "verifier",
                      read("tests/target.json")),
        release.asset("solution/solve.sh", "oracle",
                      oracle(read("solution/files/actions.jsonl"))),
    ]


def knowledge(release, paths, read, prefix, pins):
    sources, tests = [], []
    for name, digest in sorted(paths.items()):
        if name.startswith("environment/inputs/"):
            target, role = name.removeprefix("environment/"), "input"
        elif name.startswith("tests/") and name != "tests/test.sh":
            target, role = name, "verifier"
            tests.append([name, digest])
        elif name.startswith("solution/files/"):
            target, role = name, "oracle"
        else:
            continue
        data = read(name)
        sources.append(
            dict(target=target,
                 role=role,
                 sha256=digest,
                 size=len(data),
                 url=f"{HUB}/resolve/{BUNDLES}/" + quote(prefix + name)))
    slug = prefix.split("/")[1]
    pins[slug] = hashlib.sha256(json.dumps(tests).encode()).hexdigest()
    checks = json.loads(read("tests/expected.json"))["checks"]
    tools = []
    if any(c["type"] in ("xlsx_cell", "xlsx_range") for c in checks):
        tools.append("xlsx")
    if any(c.get("module") == "consulting_markets_memo" for c in checks):
        tools.append("python-docx")
    return dict(source_assets=sources,
                verifier_tools=tools,
                assets=[
                    release.asset("solution/solve.sh", "oracle",
                                  read("solution/solve.sh"))
                ])


def export(inventory, bundles, check):
    release = Release(ROOT / "datasets/ultraterminals", check)
    inventory_digest = ("fe03ad4f3852b0141d33f99299f59c48"
                        "707f8b5e178c37e58414776af4236d9c")
    list_digest = ("c29f1431f3d5cc75869afbee9f666f8c"
                   "66b92edf99f102c3521df2eac29fd6bb")
    listing = (bundles / "SHA256SUMS").read_bytes()
    if (hashlib.sha256(inventory.read_bytes()).hexdigest() != inventory_digest
            or hashlib.sha256(listing).hexdigest() != list_digest):
        raise ValueError(
            "Expected the pinned upstream inventory and checksum list")
    sums = defaultdict(dict)
    for line in listing.decode().splitlines():
        digest, filename = line.split(maxsplit=1)
        if filename.startswith("tasks/"):
            _, slug, name = filename.split("/", 2)
            sums[slug][name] = digest
    pins = {}
    for line in inventory.read_text().splitlines():
        row = json.loads(line)
        pool, slug = row["pool"], row["task_id"]
        prefix = f"tasks/{slug}/"
        if row["task_revision"] != BUNDLES or row["task_path"] != prefix[:-1]:
            raise ValueError(f"Unexpected task source for {slug}")

        def read(name):
            data = (bundles / prefix / name).read_bytes()
            if hashlib.sha256(data).hexdigest() != sums[slug][name]:
                raise ValueError(f"Checksum mismatch: {prefix}{name}")
            return data

        instruction = read("instruction.md")
        if instruction.decode() != row["instruction"]:
            raise ValueError(f"Unexpected prompt for {slug}")
        metadata = json.loads(row["source_record_json"])
        split = "train" if pool == "knowledge_work" else "train_automation"
        catalog = dict(pool=pool,
                       upstream_split=split,
                       family=metadata["task_kind"]
                       or metadata["source"].rsplit("/", 1)[-1].lower(),
                       source=metadata["source"],
                       source_license=row["source_license"])
        if pool == "business_automation":
            fields = dict(assets=business(release, read))
            prompt = row["instruction"]
        elif pool == "knowledge_work":
            fields = knowledge(release, sums[slug], read, prefix, pins)
            catalog["instruction_source"] = dict(
                sha256=sums[slug]["instruction.md"],
                size=len(instruction),
                url=f"{HUB}/resolve/{BUNDLES}/{prefix}instruction.md")
            prompt = None
        else:
            raise ValueError(f"Unexpected pool: {pool}")
        config = tomllib.loads(read("task.toml").decode())
        release.task(slug,
                     slug,
                     prompt,
                     catalog=catalog,
                     pool=pool,
                     upstream_revision=BUNDLES,
                     inventory_revision=INVENTORY,
                     agent_timeout_sec=config["agent"]["timeout_sec"],
                     verifier_timeout_sec=config["verifier"]["timeout_sec"],
                     **fields)
    if len(pins) != 502 or len(release.rows) != 712:
        raise ValueError("Expected 502 knowledge and 210 business tasks")
    pin_data = json.dumps(pins, indent=2, sort_keys=True) + "\n"
    if check:
        if PINS.read_text() != pin_data:
            raise ValueError("Knowledge-work grader pins differ")
    else:
        PINS.write_text(pin_data)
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
