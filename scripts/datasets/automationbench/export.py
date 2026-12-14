import argparse
import hashlib
import json
import re
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
PORT = ROOT / "vfs-bench-2/datasets/automationbench"
RELEASE = ROOT / "datasets/automationbench"


def instruction(slug):
    text = (PORT / slug / "harbor/instruction.md").read_text()
    prefix, tools = text.split("## Tools\n\n", 1)
    _, descriptions = tools.split("\n\n", 1)
    return (prefix + "## Tools\n\n"
            "Use the api CLI. Read /SKILL.md for examples or run "
            "api <command> --help for its arguments.\n\n" + descriptions)


def export(source, check):
    pins = json.loads((PORT / "graders/manifest.json").read_bytes())
    tasks = {p.parents[1].name for p in PORT.glob("*/harbor/task.toml")}
    if len(tasks) != 30 or tasks != pins["tasks"].keys():
        raise ValueError("Expected the 30 pinned public AutomationBench tasks")
    generated = set()

    def emit(path, data):
        target = RELEASE / path
        generated.add(target)
        if check:
            if target.read_bytes() != data:
                raise ValueError(f"Release differs at {path}")
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)

    def asset(target, data, role):
        digest = hashlib.sha256(data).hexdigest()
        path = f"assets/sha256/{digest}"
        emit(path, data)
        return dict(target=target,
                    role=role,
                    path=path,
                    sha256=digest,
                    size=len(data))

    rows = []
    for slug, pin in sorted(pins["tasks"].items()):
        private = source / slug / "workspace"
        grading = (private / "verifier/task.json").read_bytes()
        if hashlib.sha256(grading).hexdigest() != pin["files"]["task.json"]:
            raise ValueError(f"Grader input differs for {slug}")
        upstream_id = json.loads(grading)["task_name"]
        fixture = (private / "fixtures/automationbench.json").read_bytes()
        meta = json.loads(
            next(row["doc"] for row in json.loads(fixture)["doc"]
                 if row["name"] == "meta"))
        if (meta["task"] != upstream_id or meta["calls"] != 0
                or upstream_id.replace(".", "-").replace("_", "-") != slug):
            raise ValueError(f"Wrong seed for {slug}")
        path = f"tasks/{slug}/manifest.json"
        limits = tomllib.loads((PORT / slug / "harbor/task.toml").read_text())
        manifest = dict(
            schema_version=1,
            dataset="automationbench",
            cli_format="mirage-mcp",
            id=slug,
            agent_timeout_sec=int(limits["agent"]["timeout_sec"]),
            verifier_timeout_sec=int(limits["verifier"]["timeout_sec"]),
            upstream_revision=pins["upstream_commit"],
            system_time=meta["epoch"],
            assets=[
                asset("mock/fixture.json", fixture, "fixture"),
                asset("verifier/task.json", grading, "verifier"),
                asset("workspace/tools.json",
                      (PORT / slug / "workspace/tools.json").read_bytes(),
                      "tools")
            ])
        emit(path, (json.dumps(manifest, indent=2) + "\n").encode())
        rows.append(
            json.dumps(dict(id=slug,
                            upstream_id=upstream_id,
                            manifest=path,
                            instruction=instruction(slug)),
                       ensure_ascii=False))
    emit("index.jsonl", ("\n".join(rows) + "\n").encode())
    emit("LICENSE", (PORT / "graders/reference/LICENSE").read_bytes())
    extras = {
        p
        for directory in ("assets", "tasks")
        for p in (RELEASE / directory).rglob("*") if p.is_file()
    } - generated
    obsolete = {
        p
        for p in extras if p.parent == RELEASE /
        "assets/sha256" and re.fullmatch(r"[0-9a-f]{64}", p.name)
    }
    unexpected = extras if check else extras - obsolete
    if unexpected:
        raise ValueError(f"Unexpected release files: {sorted(unexpected)}")
    for path in obsolete:
        path.unlink()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--source",
        type=Path,
        default=PORT,
        help="Directory with the AutomationBench 1.5 generated workspaces")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    export(args.source, args.check)
