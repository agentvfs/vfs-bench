import argparse
import hashlib
import json
import runpy
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from release import Release  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
V2 = ROOT / "vfs-bench-2/datasets/dataspace"

VIDEO_TASKS = {
    23: "retail-rights-issues",
    24: "fund-manager-awards",
    48: "cohort-report-scope",
    85: "top-float-records",
    102: "awarded-fund-companies",
    103: "issuance-proposals-2021",
    111: "fund-returns-by-category",
    159: "repurchase-review-cycle",
    300: "benchmark-growth-cutoff",
    312: "monetary-assets-screen",
    328: "longitudinal-net-assets",
    378: "industry-restructuring-count",
    389: "depository-balance-sheet-screen",
    398: "circulating-float-groups",
}


def export(state, check):
    release = Release(ROOT / "datasets/dataspace", check)
    meta = json.loads((V2 / "graders/manifest.json").read_bytes())
    archive = ("https://huggingface.co/datasets/HKUSTDial/DataSpace/resolve/" +
               meta["dataset_revision"] + "/release/DataSpace-Benchmark.zip")
    legacy = runpy.run_path(str(V2 / "convert.py"))
    videos = {slug: f"task_{i}" for i, slug in VIDEO_TASKS.items()}
    if set(videos.values()) != set(legacy["SKIPPED"]):
        raise ValueError("Review the upstream video task selection")
    entries = dict(sorted(meta["tasks"].items()))
    entries.update((slug, {
        "task_id": videos[slug]
    }) for slug in sorted(videos))
    for slug, spec in entries.items():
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
            if key in spec and asset["sha256"] != spec[key]:
                raise ValueError(f"Unexpected {target} for {slug}")
            assets.append(asset)
        oracle = V2 / slug / "harbor/solution/solve.sh"
        if oracle.is_file():
            assets.append(
                release.asset("solution/solve.sh", "oracle",
                              oracle.read_bytes()))
        if slug in videos:
            question = json.loads(
                (inputs.parent / "task.json").read_text())["question"]
            instruction = legacy["prompt"](upstream, question, "/workspace",
                                           "/output/prediction.csv")
        else:
            instruction = (V2 / slug / "harbor/instruction.md").read_text()
        release.task(slug,
                     upstream,
                     instruction,
                     upstream_revision=meta["dataset_revision"],
                     agent_timeout_sec=1800,
                     verifier_timeout_sec=300,
                     assets=assets,
                     source_assets=source,
                     **({
                         "video_briefing": True
                     } if slug in videos else {}))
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
