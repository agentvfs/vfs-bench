import argparse
import hashlib
import json
import shlex
import tomllib
from pathlib import Path

import pyarrow.parquet as pq
import yaml
from corrections import KLEIN, corrected_verifiers
from domains import export_domains

ROOT = Path(__file__).resolve().parents[3]
PORT = ROOT / "vfs-bench-2/datasets/enterpriseops"
RELEASE = ROOT / "datasets/enterpriseops"
VENDOR = ROOT / "vfsbench/suites/vendor/enterpriseops"
REVISION = "c8e538eae8a6205294f0a86675fefdc1fac408f6"


def encode(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode()


def export(state, check):
    written = set()

    def emit(path, data):
        if path not in written:
            if check:
                if path.read_bytes() != data:
                    raise ValueError(f"Release differs at {path}")
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            written.add(path)

    def asset(target, role, data):
        digest = hashlib.sha256(data).hexdigest()
        path = "assets/sha256/" + digest
        emit(RELEASE / path, data)
        return dict(target=target,
                    role=role,
                    path=path,
                    sha256=digest,
                    size=len(data))

    pins = json.loads((PORT / "graders/manifest.json").read_bytes())["tasks"]
    prompts = {
        row["task_id"]: row
        for row in pq.read_table(
            state / "hf/oracle/csm.parquet",
            columns=["task_id", "system_prompt", "user_prompt"]).to_pylist()
    }
    if len(pins) != 103 or pins.keys() != prompts.keys():
        raise ValueError("Unexpected EnterpriseOps CSM task selection")
    rows, seeds, corrections = [], {}, {}
    for slug in sorted(pins):
        prompt = prompts[slug]
        source = PORT / slug
        files = source / "workspace"
        workspace = yaml.safe_load((files / "workspace.yaml").read_bytes())
        fixture = json.loads(
            (files / "fixtures/enterpriseops_csm.json").read_bytes())
        seed = Path(fixture["seed"][0]["db"])
        database = asset("mock/seed.sql", "fixture",
                         (state / "dbs" / seed).read_bytes())
        seeds[seed.stem] = database["sha256"]
        checks = (files / "verifier/verifiers.json").read_bytes()
        if hashlib.sha256(
                checks).hexdigest() != pins[slug]["files"]["verifiers.json"]:
            raise ValueError(f"Unexpected upstream verifier for {slug}")
        original = json.loads(checks)
        corrected = corrected_verifiers(slug, original)
        extra_assets = []
        if corrected is not None:
            extra_assets.append(
                asset("verifier/upstream.json", "verifier", checks))
            checks = encode(corrected)
            patch = {"sha256": hashlib.sha256(checks).hexdigest()}
            queries = [v["validation_config"]["query"] for v in corrected]
            if queries != pins[slug]["native_state"]["sn-csm-server"][
                    "queries"]:
                patch["queries"] = queries
            corrections[slug] = patch
        catalog = json.loads((files / "tools.json").read_bytes())
        service, = catalog
        names = {t["name"] for t in service["tools"]}
        for tool in service["tools"]:
            del tool["endpoint"]
        steps = json.loads((PORT / "solutions" / f"{slug}.json").read_bytes())
        if slug == KLEIN:
            # The upstream reference moves the new case into active work.
            # Both ServiceNow and the mock let its SLA tick without that step.
            steps = [
                step for step in steps if step != {
                    "tool": "update_case",
                    "args": {
                        "case_id": 1233,
                        "state": "in_progress"
                    }
                }
            ]
        lines = ["#!/bin/sh", "set -e"]
        for step in steps:
            if step["tool"] not in names:
                raise ValueError(
                    f"Oracle requested an unselected tool in {slug}")
            args = json.dumps(step["args"],
                              ensure_ascii=False,
                              separators=(",", ":"))
            lines.append(
                shlex.join(
                    [service["name"], step["tool"].replace("_", "-"), args]))
        solution = ("\n".join(lines) + "\n").encode()
        cli = workspace["workspace"]["clis"][service["name"]]
        limits = tomllib.loads((source / "harbor/task.toml").read_text())
        manifest = dict(
            schema_version=1,
            dataset="enterpriseops",
            id=slug,
            upstream_revision=REVISION,
            domain="csm",
            seed_id=seed.stem,
            headers=cli["config"]["headers"],
            epoch=workspace["fakes"]["enterpriseops_csm"]["epoch"],
            agent_timeout_sec=int(limits["agent"]["timeout_sec"]),
            verifier_timeout_sec=int(limits["verifier"]["timeout_sec"]),
            assets=[
                database,
                asset("prompt/system.md", "system_prompt",
                      prompt["system_prompt"].encode()),
                asset("workspace/tools.json", "tools", encode(catalog)),
                asset("verifier/verifiers.json", "verifier", checks),
                asset("solution/solve.sh", "oracle", solution),
                *extra_assets,
            ])
        if corrected is not None:
            manifest["upstream_verifiers"] = "verifier/upstream.json"
        path = f"tasks/{slug}/manifest.json"
        emit(RELEASE / path, encode(manifest))
        rows.append(
            json.dumps(dict(id=slug,
                            upstream_id=slug,
                            domain="csm",
                            manifest=path,
                            system_prompt_file="prompt/system.md",
                            instruction=prompt["user_prompt"]),
                       ensure_ascii=False))
    domains, sources, missing_tools = export_domains(state, PORT, RELEASE,
                                                     asset, emit, encode)
    rows.extend(domains)
    emit(VENDOR / "sources.json", encode(sources))
    emit(
        Path(__file__).with_name("unavailable-tools.json"),
        encode(missing_tools))
    emit(RELEASE / "index.jsonl", ("\n".join(rows) + "\n").encode())
    emit(
        Path(__file__).with_name("seed-hashes.json"),
        encode(dict(sorted(seeds.items()))))
    emit(
        Path(__file__).with_name("corrected-verifiers.json"),
        encode(corrections))
    license_text = (state / "src/LICENSE").read_bytes()
    emit(RELEASE / "LICENSE", license_text.rstrip(b"\n") + b"\n")
    emit(VENDOR / "LICENSE", license_text)
    extra = {
        p
        for d in ("assets", "tasks")
        for p in (RELEASE / d).rglob("*") if p.is_file()
    } - written
    if extra:
        raise ValueError(f"Unexpected release files: {sorted(extra)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--state",
                        type=Path,
                        default=ROOT / "vfs-bench-2/state/enterpriseops")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    export(args.state, args.check)
