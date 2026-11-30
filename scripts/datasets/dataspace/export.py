import argparse
import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from release import Release  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
V2 = ROOT / "vfs-bench-2/datasets/dataspace"


def export(state, check):
    release = Release(ROOT / "datasets/dataspace", check)
    meta = json.loads((V2 / "graders/manifest.json").read_bytes())
    archive = ("https://huggingface.co/datasets/HKUSTDial/DataSpace/resolve/" +
               meta["dataset_revision"] + "/release/DataSpace-Benchmark.zip")
    for slug, spec in sorted(meta["tasks"].items()):
        upstream = spec["task_id"]
        inputs = state / "benchmark/input" / upstream / "context"
        if not inputs.is_dir():
            raise FileNotFoundError(inputs)
        source = []
        for path in sorted(inputs.rglob("*")):
            if not path.is_file():
                continue
            name = path.relative_to(state / "benchmark").as_posix()
            with path.open("rb") as stream:
                digest = hashlib.file_digest(stream, "sha256").hexdigest()
            source.append(
                dict(target="context/" + path.relative_to(inputs).as_posix(),
                     role="input",
                     sha256=digest,
                     size=path.stat().st_size,
                     path="vfs-bench-2/state/dataspace/benchmark/" + name,
                     url=archive,
                     archive_member="DataSpace-Benchmark/" + name))
        assets = []
        for target, filename, key in (("config.json",
                                       f"evaluation/configs/{upstream}.json",
                                       "config_sha256"),
                                      ("gold.csv",
                                       f"output/{upstream}/gold.csv",
                                       "gold_sha256")):
            asset = release.asset("verifier/" + target, "verifier",
                                  (state / "benchmark" /
                                   filename).read_bytes())
            if asset["sha256"] != spec[key]:
                raise ValueError(f"Unexpected {target} for {slug}")
            assets.append(asset)
        oracle = V2 / slug / "harbor/solution/solve.sh"
        if oracle.is_file():
            assets.append(
                release.asset("solution/solve.sh", "oracle",
                              oracle.read_bytes()))
        release.task(slug,
                     upstream,
                     (V2 / slug / "harbor/instruction.md").read_text(),
                     upstream_revision=meta["dataset_revision"],
                     agent_timeout_sec=1800,
                     verifier_timeout_sec=300,
                     assets=assets,
                     source_assets=source)
    release.write("LICENSE", (V2 / "graders/reference/LICENSE").read_bytes())
    release.finish()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--state",
                        type=Path,
                        default=ROOT / "vfs-bench-2/state/dataspace")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    export(args.state, args.check)
