import argparse
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REFERENCE = HERE / "reference"
RELEASE = HERE.parents[3] / "datasets/automationbench"
SOURCE_DIGEST = (
    "8ad028f2c8b791fedc26d060d9eed9cac8cc2576e14ecb73630d1c2966e66228")
RUNTIME = ("engine.py", "review.py", "routes.json")
WORKSPACE = {
    "mock/fixture.json": "fixtures/automationbench.json",
    "workspace/tools.json": "tools.json",
    "verifier/task.json": "verifier/task.json",
}
sys.path.insert(0, str(HERE))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def reference_hashes():
    files = {
        p.relative_to(REFERENCE).as_posix(): digest(p)
        for p in sorted(REFERENCE.rglob("*"))
        if p.is_file() and "__pycache__" not in p.parts
    }
    if hashlib.sha256(json.dumps(
            files, sort_keys=True).encode()).hexdigest() != SOURCE_DIGEST:
        raise ValueError("Pinned Zapier source drift")
    return files


def routes():
    from engine import search

    catalog = []
    for name, schema in sorted(search._load_schemas().items()):
        for endpoint in schema["endpoints"]:
            url = search._compute_url(name, schema.get("baseUrl", ""),
                                      endpoint["path"])
            parameters = {
                key: {
                    "location": spec["location"],
                    "type": spec.get("type")
                }
                for key, spec in endpoint["parameters"].items()
            }
            catalog.append(
                dict(service=name,
                     method=endpoint["method"],
                     url=url,
                     parameters=parameters))
    return json.dumps(catalog, separators=(",", ":")) + "\n"


def task_hashes(folder, revision, release):
    if not release:
        return {
            key: digest(folder / "workspace" / name)
            for key, name in WORKSPACE.items()
        }
    path = RELEASE / "tasks" / folder.name / "manifest.json"
    manifest = json.loads(path.read_bytes())
    if manifest["upstream_revision"] != revision:
        raise ValueError(f"Wrong upstream revision for {folder.name}")
    hashes = {
        asset["target"]: digest(RELEASE / asset["path"])
        for asset in manifest["assets"]
    }
    if hashes.keys() != WORKSPACE.keys():
        raise ValueError(f"Unexpected assets for {folder.name}")
    return hashes


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument(
        "--check-release",
        action="store_true",
        help="Verify tracked files without local Harbor inputs")
    args = parser.parse_args()
    reference = reference_hashes()
    target = HERE / "manifest.json"
    if args.check_release:
        revision = json.loads(target.read_bytes())["upstream_commit"]
    else:
        from engine import REVISION
        revision = REVISION
        catalog = HERE / "routes.json"
        data = routes()
        if args.check:
            if catalog.read_text() != data:
                raise ValueError("HTTP catalog drift")
        else:
            catalog.write_text(data)
    tasks = {}
    for path in sorted(HERE.parent.glob("*/harbor/task.toml")):
        folder = path.parents[1]
        pins = task_hashes(folder, revision, args.check_release)
        tasks[folder.name] = dict(
            runtime="typescript",
            files={"task.json": pins.pop("verifier/task.json")},
            inputs=pins,
            native_state={
                "automationbench": {
                    "service": "automationbench",
                    "tables": ["doc"]
                }
            })
    if len(tasks) != 30:
        raise ValueError(f"Expected 30 public tasks, found {len(tasks)}")
    pins = dict(upstream_commit=revision,
                reference=reference,
                runtime={p: digest(HERE / p)
                         for p in RUNTIME},
                tasks=tasks)
    data = json.dumps(pins, indent=2) + "\n"
    if args.check or args.check_release:
        if target.read_text() != data:
            raise ValueError("AutomationBench grader or input drift")
    else:
        target.write_text(data)
    print(f"{len(tasks)} AutomationBench 1.5 definitions verified")


if __name__ == "__main__":
    main()
