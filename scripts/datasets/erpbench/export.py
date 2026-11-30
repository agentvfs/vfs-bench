import argparse
import hashlib
import json
import re
import sqlite3
import tomllib
from pathlib import Path

from commands import command

ROOT = Path(__file__).resolve().parents[3]
PORT = ROOT / "vfs-bench-2/datasets/erpbench"
RELEASE = ROOT / "datasets/erpbench"
VENDOR = ROOT / "vfsbench/suites/vendor/erpbench"
REVISION = "5bdf458165fee71f6a7965ea30ca33dfbbce1332"


def export(state, check):
    generated = set()

    def emit(path, data):
        generated.add(path)
        if check:
            if path.read_bytes() != data:
                raise ValueError(f"Release differs at {path}")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)

    def asset(target, role, data):
        digest = hashlib.sha256(data).hexdigest()
        path = "assets/sha256/" + digest
        emit(RELEASE / path, data)
        return dict(target=target,
                    role=role,
                    sha256=digest,
                    path=path,
                    size=len(data))

    rows, seeds = [], {}
    src = state / "src"
    upstream = src / "benchmark/erpbench100/release/harbor/tasks"
    pins = json.loads((PORT / "graders/manifest.json").read_bytes())
    for slug, pin in sorted(pins["tasks"].items()):
        reference = upstream / slug
        task = (reference / "tests/task.json").read_bytes()
        if hashlib.sha256(task).hexdigest() != pin["files"]["task.json"]:
            raise ValueError(f"Unexpected upstream task {slug}")
        fixture = (state / "kit" / f"{slug}.json").read_bytes()
        kit = json.loads(fixture)
        if kit["task"]["task_id"] != slug or not kit["witnesses"]:
            raise ValueError(f"Unexpected seed for {slug}")
        seeds[slug] = hashlib.sha256(kit["sql"].encode()).hexdigest()
        limits = tomllib.loads((PORT / slug / "harbor/task.toml").read_text())
        manifest = dict(
            schema_version=1,
            dataset="erpbench",
            id=slug,
            upstream_revision=REVISION,
            agent_timeout_sec=int(limits["agent"]["timeout_sec"]),
            verifier_timeout_sec=int(limits["verifier"]["timeout_sec"]),
            assets=[
                asset("mock/fixture.json", "fixture", fixture),
                asset("verifier/task.json", "verifier", task),
                asset("workspace/tools.json", "tools",
                      (PORT / slug / "workspace/tools.json").read_bytes())
            ])
        oracle = json.loads(
            (reference / "reference.json").read_bytes())["oracle_steps"]
        with sqlite3.connect(":memory:") as database:
            database.executescript(kit["sql"])
            names = dict(
                database.execute("SELECT file_id, name FROM drive_files"))
        lines = [command(step, names, slug) for step in oracle]
        script = ("#!/bin/sh\nset -e\n" + "\n".join(lines) + "\n").encode()
        manifest["assets"].append(asset("solution/solve.sh", "oracle", script))
        path = f"tasks/{slug}/manifest.json"
        emit(RELEASE / path, (json.dumps(manifest, indent=2) + "\n").encode())
        rows.append(
            json.dumps(dict(
                id=slug,
                upstream_id=slug,
                manifest=path,
                instruction=(reference /
                             "instruction.md").read_text().strip()),
                       ensure_ascii=False))
    emit(RELEASE / "index.jsonl", ("\n".join(rows) + "\n").encode())
    emit(
        Path(__file__).with_name("seed-hashes.json"),
        (json.dumps(seeds, indent=2) + "\n").encode())
    for name in ("LICENSE-DATA", "NOTICE"):
        emit(RELEASE / name, (src / name).read_bytes())
    emit(VENDOR / "LICENSE", (src / "LICENSE").read_bytes())
    emit(VENDOR / "NOTICE", (src / "NOTICE").read_bytes())
    extras = {
        p
        for d in ("assets", "tasks")
        for p in (RELEASE / d).rglob("*") if p.is_file()
    } - generated
    for path in extras:
        stale_asset = (path.parent == RELEASE / "assets/sha256"
                       and re.fullmatch("[0-9a-f]{64}", path.name))
        if check or not stale_asset:
            raise ValueError(f"Unexpected release file {path}")
        path.unlink()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--state",
                        type=Path,
                        default=ROOT / "vfs-bench-2/state/erpbench")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    export(args.state, args.check)
