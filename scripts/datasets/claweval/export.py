import argparse
import hashlib
import json
import sys
import tomllib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from release import Release  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
V2 = ROOT / "vfs-bench-2/datasets/claweval"
REVISION = "5680b8b11ff2ee5dd2b07b89086a29a5c5c984d7"
# Original graders that always complete without a model judge.
TASKS = (39, 40, 41, 42, 43, 44, 86, 87, 88, 92, 93, 94, 95, 99)


def export(check=False):
    release = Release(ROOT / "datasets/claweval", check)
    pins = {}
    for number in TASKS:
        folder, = V2.glob(f"T{number:03d}*")
        limits = tomllib.loads((folder / "harbor/task.toml").read_text())
        assets = []
        for directory, category in (("workspace", "workspace"),
                                    ("harbor/solution", "oracle")):
            for path in sorted((folder / directory).rglob("*")):
                if not path.is_file():
                    continue
                target = path.relative_to(folder).as_posix().removeprefix(
                    "harbor/")
                role = "verifier" if target.startswith(
                    "workspace/verifier/") else category
                data = path.read_bytes()
                if target == "solution/trajectory.py":
                    target = "solution/trajectory.sh"
                    data = Path(__file__).with_name(
                        "trajectory.sh").read_bytes()
                if target == "solution/solve.sh":
                    data = data.replace(
                        b'python3 /solution/trajectory.py "$S" '
                        b'/solution/reply.md /logs/agent/trajectory.json',
                        b'sh /solution/trajectory.sh')
                assets.append(release.asset(target, role, data))
        release.task(
            folder.name,
            folder.name, (folder / "harbor/instruction.md").read_text(),
            upstream_revision=REVISION,
            agent_timeout_sec=int(limits["agent"]["timeout_sec"]),
            verifier_timeout_sec=int(limits["verifier"]["timeout_sec"]),
            assets=assets)
        manifest = release.root / release.rows[-1]["manifest"]
        pins[folder.name] = hashlib.sha256(manifest.read_bytes()).hexdigest()
    notices = (V2.parents[1] / "THIRD_PARTY_LICENSES").read_text()
    license_text = notices.split("--- Claw-Eval\n", 1)[1].split("\n--- ", 1)[0]
    release.write("LICENSE", (license_text.strip() + "\n").encode())
    release.finish()
    path = ROOT / "vfsbench/suites/claweval_tasks.json"
    data = json.dumps(pins, indent=2) + "\n"
    if check:
        if path.read_text() != data:
            raise ValueError("Claw-Eval task manifest digests changed")
    else:
        path.write_text(data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    export(parser.parse_args().check)
