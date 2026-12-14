import argparse
import hashlib
import json
import re
import sys
import tomllib
from collections import Counter
from datetime import datetime
from functools import cache
from pathlib import Path

import yaml
from vfsbench import Dataset, TrialConfig
from vfsbench.catalog import _digest, _matches, _relative
from vfsbench.suites import execution_status

ROOT = Path(__file__).resolve().parents[2]
V2 = ROOT / "vfs-bench-2/datasets"
SUITES = ROOT / "vfsbench/suites"


@cache
def pins(path):
    return json.loads(path.read_bytes())


@cache
def check_source(path, digest, size):
    # The seed archives can be shared by hundreds of tasks.
    if path is None or not path.exists():
        return False
    if not path.resolve().is_relative_to(ROOT) or not _matches(
            path, digest, size):
        raise ValueError(f"Source integrity mismatch for {path}")
    return True


def source_present(asset):
    digest = _digest(asset)
    if not re.match(r"https://[^?#]+/[0-9a-f]{40}/", asset["url"]):
        raise ValueError(
            f"Unpinned source URL for {asset.get('target', 'prompt')}")
    if "archive_member" in asset:
        _relative(asset["archive_member"])
    path = ROOT / _relative(asset["path"]) if asset.get("path") else None
    return check_source(path, digest, asset["size"])


def check_settings(task, manifest, bindings):
    suite = manifest["dataset"]
    port = V2 / suite
    catalog = port / "graders/manifest.json"
    grader = pins(catalog) if catalog.is_file() else {}
    pin = grader.get("tasks", grader).get(task.id)
    spec = port / task.id / "harbor/task.toml"
    if (pin is not None) != spec.is_file():
        raise ValueError("Inconsistent v2 task and grader inventory")
    limits = tomllib.loads(spec.read_text()) if pin is not None else {}
    for section in ("agent", "verifier"):
        key = section + "_timeout_sec"
        if key in manifest or limits:
            seconds = manifest.get(key)
            if type(seconds) is not int or seconds <= 0:
                raise ValueError(f"Invalid or missing {key}")
            if limits and seconds != limits[section]["timeout_sec"]:
                raise ValueError(f"{key} differs from {spec}")
    for key in ("system_time", "epoch"):
        if key in manifest and datetime.fromisoformat(
                manifest[key]).tzinfo is None:
            raise ValueError(f"Missing timezone in {key}")

    if pin is not None:
        revision = grader.get("dataset_revision",
                              grader.get("upstream_commit"))
        if revision and manifest["upstream_revision"] != revision:
            raise ValueError("Upstream revision differs from v2")
        for name, digest in pin.get("files", {}).items():
            target = "verifier/" + name
            if suite in {"liveclawbench", "claweval"}:
                target = "workspace/" + target
            # Corrected EnterpriseOps tasks retain the original verifier.
            target = manifest.get("upstream_verifiers", target)
            if bindings[target]["sha256"] != digest:
                raise ValueError(f"{target} differs from the v2 grader pin")

    return pin


def check_inputs(task, manifest, bindings, files, pin):
    suite = manifest["dataset"]
    if suite in {"liveclawbench", "claweval"}:
        trusted = pins(SUITES / f"{suite}_tasks.json")
        data = (json.dumps(manifest, indent=2) + "\n").encode()
        if hashlib.sha256(data).hexdigest() != trusted[task.id]:
            raise ValueError("Unrecognized workspace manifest")
        workspace = yaml.safe_load(
            files["workspace/workspace.yaml"].read_bytes())
        for fake in workspace["fakes"].values():
            if bindings["workspace/" + fake["fixture"]]["role"] != "workspace":
                raise ValueError("Missing public service fixture")
    elif suite == "automationbench":
        if not pin or any(bindings[key]["sha256"] != digest
                          for key, digest in pin["inputs"].items()):
            raise ValueError("AutomationBench fixture or tools differ from v2")
        rows = json.loads(files["mock/fixture.json"].read_bytes())["doc"]
        meta = json.loads(next(r["doc"] for r in rows if r["name"] == "meta"))
        if meta["task"] != task.upstream_id or meta["epoch"] != manifest[
                "system_time"]:
            raise ValueError("AutomationBench task or scenario time mismatch")
    elif suite == "complexmcp":
        expected = json.loads(files["verifier/expected.json"].read_bytes())
        if (not pin or manifest["apps"] != pin["apps"]
                or set(expected) != set(pin["apps"])
                or manifest["row_sha256"] != pin["row_sha256"]):
            raise ValueError("ComplexMCP apps or row differ from v2")
    elif suite == "dataspace":
        config = json.loads(files["verifier/config.json"].read_bytes())
        if (config["task_id"] != task.upstream_id
                or "verifier/gold.csv" not in files):
            raise ValueError("Mismatched CSV verifier inputs")
        if pin and (bindings["verifier/gold.csv"]["sha256"]
                    != pin["gold_sha256"]
                    or bindings["verifier/config.json"]["sha256"]
                    != pin["config_sha256"]):
            raise ValueError("CSV verifier inputs differ from v2")
        if (manifest.get("video_briefing")
                and "context/video/briefing.mp4" not in bindings):
            raise ValueError("Missing video briefing")
    elif suite == "erpbench" or (suite == "enterpriseops"
                                 and manifest["domain"] == "csm"):
        trusted = pins(ROOT / "scripts/datasets" / suite / "seed-hashes.json")
        if suite == "erpbench":
            fixture = json.loads(files["mock/fixture.json"].read_bytes())
            digest = hashlib.sha256(fixture["sql"].encode()).hexdigest()
            seed = task.id
        else:
            digest = bindings["mock/seed.sql"]["sha256"]
            seed = manifest["seed_id"]
        if trusted[seed] != digest:
            raise ValueError("Unexpected mock SQL seed")
    elif suite == "enterpriseops":
        trusted = pins(SUITES / "vendor/enterpriseops/sources.json")
        if (bindings["mock/seeds.zip"]["sha256"] != trusted["seeds"]
                or bindings["mock/tasks.parquet"]["sha256"]
                != trusted["domains"][manifest["domain"]]):
            raise ValueError("Unrecognized EnterpriseOps source")
    elif suite == "ultraterminals" and manifest["pool"] == "knowledge_work":
        trusted = pins(SUITES / "vendor/ultraterminals/knowledge-graders.json")
        tests = [[name, bindings[name]["sha256"]] for name in sorted(bindings)
                 if name.startswith("tests/")]
        if hashlib.sha256(
                json.dumps(tests).encode()).hexdigest() != trusted[task.id]:
            raise ValueError("Unrecognized UltraTerminals verifier")
    elif suite == "ultraterminals":
        from vfsbench.suites.vendor.ultraterminals.apps import same

        initial = json.loads(files["inputs/world.json"].read_bytes())
        target = json.loads(files["verifier/target.json"].read_bytes())
        if initial.keys() != target.keys() or same(initial, target):
            raise ValueError("Expected a change within the seeded apps")
    elif suite == "toolathlon":
        if manifest["grader"]["source"] not in bindings:
            raise ValueError("Missing Toolathlon grader")
        for file in ("toolathlon_inputs.json",
                     "toolathlon_services_inputs.json"):
            for name, digest in pins(SUITES / file).get(task.id, {}).items():
                if bindings[name]["sha256"] != digest:
                    raise ValueError(f"Unexpected Toolathlon input {name}")


def audit_task(task, suite):
    row = task.metadata
    manifest = task.manifest
    if (manifest["dataset"] != suite
            or row["manifest"] != f"tasks/{task.id}/manifest.json"):
        raise ValueError("Manifest belongs to another suite or task")
    for key in ("pool", "domain"):
        if row.get(key) != manifest.get(key):
            raise ValueError(f"Manifest disagrees with index on {key}")
    files = task.materialize()
    bindings = {name: asset for name, (_, asset) in task._bindings.items()}
    missing = sum(not source_present(asset)
                  for asset in manifest.get("source_assets", []))
    if row["instruction"] is None:
        source = row["instruction_source"]
        present = source_present(source)
        if "shared/task.md" in bindings:
            if any(bindings["shared/task.md"][k] != v
                   for k, v in source.items()):
                raise ValueError("Conflicting prompt sources")
        else:
            missing += not present
    elif not task.instruction.strip():
        raise ValueError("Empty instruction")
    if row.get("system_prompt_file") and not task.system_prompt.strip():
        raise ValueError("Empty system prompt")
    for name, asset in bindings.items():
        private = name.startswith(("verifier/", "workspace/verifier/"))
        if private and asset["role"] not in {"verifier", "expected"}:
            raise ValueError(f"Incorrect private asset role for {name}")
        if name.startswith("solution/") != (asset["role"] == "oracle"):
            raise ValueError(f"Incorrect oracle binding for {name}")
    pin = check_settings(task, manifest, bindings)
    check_inputs(task, manifest, bindings, files, pin)
    status, detail = execution_status(task, TrialConfig())
    if status == "needs adapter":
        raise ValueError(f"Missing adapter for {suite}")
    return dict(dataset=suite,
                id=task.id,
                status=status,
                detail=detail,
                external_sources=missing,
                oracle="solution/solve.sh" in bindings,
                system_time=manifest.get("system_time", manifest.get("epoch")),
                agent_timeout_sec=manifest.get("agent_timeout_sec"),
                verifier_timeout_sec=manifest.get("verifier_timeout_sec"))


def audit(root):
    pins.cache_clear()
    check_source.cache_clear()
    dataset = Dataset(root, local_files_only=True)
    if not dataset:
        raise ValueError("Empty release")
    used, upstream = set(), set()
    for task in dataset:
        if task.upstream_id in upstream:
            raise ValueError(f"Duplicate upstream ID {task.upstream_id}")
        upstream.add(task.upstream_id)
        try:
            record = audit_task(task, root.name)
        except (KeyError, ValueError, TypeError, OSError,
                yaml.YAMLError) as error:
            raise ValueError(f"{task.id}: {error}") from error
        used.add(task.metadata["manifest"])
        used.update(a["path"] for a in task.manifest["assets"])
        yield record
    for folder in ("assets", "tasks"):
        for path in (root / folder).rglob("*"):
            if path.is_file() and path.relative_to(
                    root).as_posix() not in used:
                raise ValueError(f"Orphan release file {path}")


def main():
    parser = argparse.ArgumentParser(
        description="Check benchmark releases offline.")
    releases = {
        p.name: p
        for p in sorted((ROOT / "datasets").iterdir()) if p.is_dir()
    }
    parser.add_argument("suites",
                        nargs="*",
                        help="Suite names, defaulting to all releases")
    parser.add_argument("--jsonl",
                        action="store_true",
                        help="Print one JSON record per task")
    args = parser.parse_args()
    for name in args.suites or releases:
        if name not in releases:
            parser.error(f"Unknown release {name}")
        counts = Counter()
        try:
            for record in audit(releases[name]):
                counts[record["status"]] += 1
                if args.jsonl:
                    print(json.dumps(record))
        except (KeyError, ValueError, OSError) as error:
            parser.exit(1, f"{name}: {error}\n")
        print(f"{name}: {counts.total()} tasks, {dict(counts)}",
              file=sys.stderr)


if __name__ == "__main__":
    main()
