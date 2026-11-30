import argparse
import hashlib
import json
import runpy
import sys
import tomllib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from release import Release  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
V2 = ROOT / "vfs-bench-2/datasets/liveclawbench"
REVISION = "303dc77ea8d8b6c5b6fc561348b24d13f0c4e448"


def export(check):
    release = Release(ROOT / "datasets/liveclawbench", check)
    definitions = json.loads((V2 / "graders/manifest.json").read_bytes())
    judged = set(runpy.run_path(str(V2 / "convert.py"))["JUDGED"])
    for slug in sorted(definitions.keys() - judged):
        folder = V2 / slug
        limits = tomllib.loads((folder / "harbor/task.toml").read_text())
        assets = []
        for path in sorted((folder / "workspace").rglob("*")):
            if not path.is_file():
                continue
            name = path.relative_to(folder).as_posix()
            role = "verifier" if name.startswith(
                "workspace/verifier/") else "workspace"
            assets.append(release.asset(name, role, path.read_bytes()))
        oracle = folder / "harbor/solution/solve.sh"
        script = oracle.read_bytes()
        if slug == "flight-seat-selection-failed":
            # The guest's Python sees the workbench disks. The Mirage shell
            # transfers its final ATIF into Harbor's virtual log directory.
            path = b'with open("/logs/agent/trajectory.json", "w") as f:'
            if script.count(path) != 1:
                raise ValueError(
                    "The flight reference changed its ATIF writer")
            script = script.replace(
                path, b'with open("/tmp/flight-trajectory.json", "w") as f:')
            script += (b"mkdir -p /logs/agent\ncp /tmp/flight-trajectory.json "
                       b"/logs/agent/trajectory.json\n")
        assets.append(release.asset("solution/solve.sh", "oracle", script))
        for path in sorted(oracle.parent.rglob("*")):
            if path.is_file() and path != oracle:
                assets.append(
                    release.asset(
                        "solution/" +
                        path.relative_to(oracle.parent).as_posix(), "oracle",
                        path.read_bytes()))
        release.task(slug,
                     slug, (folder / "harbor/instruction.md").read_text(),
                     upstream_revision=REVISION,
                     agent_timeout_sec=int(limits["agent"]["timeout_sec"]),
                     verifier_timeout_sec=int(
                         limits["verifier"]["timeout_sec"]),
                     assets=assets)
    notices = (V2.parents[1] / "THIRD_PARTY_LICENSES").read_text()
    license_text = notices.split("--- LiveClawBench\n",
                                 1)[1].split("\n--- ", 1)[0]
    release.write("LICENSE", (license_text.strip() + "\n").encode())
    release.finish()
    pins = {
        row["id"]:
        hashlib.sha256(
            (release.root / row["manifest"]).read_bytes()).hexdigest()
        for row in release.rows
    }
    path = ROOT / "vfsbench/suites/liveclawbench_tasks.json"
    data = json.dumps(pins, indent=2) + "\n"
    if check:
        if path.read_text() != data:
            raise ValueError(f"Task manifest digests changed: {path}")
    else:
        path.write_text(data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    export(parser.parse_args().check)
