"""Write or check the WideSearch-Verified tasks, from what download.py fetched.

    python -I datasets/widesearch/convert.py [--check]

Each English task of ``widesearch.jsonl`` that ``graders/verified.json`` keeps
becomes ``ws_verified_<nnn>/`` here, on vfsbench_harbor's mirage environment,
with the audit's edits from ``graders/verified/edits/<ws_en_id>.json`` applied
to its instruction and gold table (see verified.py):

- ``harbor/instruction.md``: the edited ``query``, then a section on this
  workspace: a shell, the web through ``tvly`` alone, and the table written
  to ``/workspace/output.md``;
- ``harbor/task.toml``: the judge's settings for the grader, an agent
  timeout of ``AGENT_TIMEOUT``, no internet beyond the workspace's;
- ``harbor/solution/solve.sh``: the oracle, the gold table as a Markdown
  table, written by the shell alone (the workspace has no Python);
- ``workspace/workspace.yaml``: no Python machine, curl and wget refused,
  ``tvly`` installed with ``TAVILY_API_KEY``, and ``api.tavily.com`` the
  only internet host.

It also writes the gold the grader reads, ``graders/verified/data/``
(upstream's data layout: ``widesearch.jsonl`` and
``widesearch_gold/<id>.csv``), ``graders/manifest.json`` (each task's result
file, and the sha256 of its gold table and of its ``widesearch.jsonl``
line, which graders/index.ts checks before it grades),
``graders/upstream.json`` (the pinned code and data) and
``harbor/job.yaml``. ``solve.sh`` and ``graders/verified/data/`` hold the
answers and are not committed (.gitignore): download.py runs this script to
write them.

``--check`` writes nothing and exits 1 if a file differs from what it would
write, or if a ``ws_*`` folder or a file in one is not its.
"""
import argparse
import csv
import hashlib
import io
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import verified  # noqa: E402

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
STATE = ROOT / "state" / "widesearch"
DATA = STATE / "data"
AGENT_TIMEOUT = 3600.0
# One judge prompt per judged column, each retried up to 8 times.
VERIFIER_TIMEOUT = 1800.0
RESULT = "/workspace/output.md"
EOF = "WIDESEARCH_TABLE"

OVERLAY = '''
## This workspace

You work in a shell over a virtual filesystem. The only way to the web is
the `tvly` command (Tavily: `search`, `extract`, `crawl`, `map`, `research`);
run `tvly --help`, or read `/SKILL.md`, for its options. Python, curl and
wget are not available. Shell tools such as `jq`, `grep`, `sed`, `awk` and
`sort` are, and you can keep notes and fetched pages in files.

Write the final Markdown table, with the columns named above, to
`/workspace/output.md`. Only that file is graded.
'''

TASK_TOML = '''version = "1.0"

[task]
name = "vfs-bench-2/widesearch.{name}"

[metadata]
language = "{language}"
upstream = "ByteDance-Seed/WideSearch@{commit}"
data = "huggingface.co/datasets/ByteDance-Seed/WideSearch@{data}"

[verifier]
timeout_sec = {verifier_timeout}

[verifier.env]
JUDGE_API_KEY = "${{JUDGE_API_KEY:-}}"
JUDGE_API_BASE = "${{JUDGE_API_BASE:-https://api.openai.com/v1}}"
JUDGE_MODEL = "${{JUDGE_MODEL:-gpt-4.1}}"
JUDGE_MODEL_PREFIX = "${{JUDGE_MODEL_PREFIX:-}}"

[agent]
timeout_sec = {agent_timeout}

[environment]
build_timeout_sec = 600.0
cpus = 1
memory_mb = 4096
allow_internet = false
'''

WORKSPACE_YAML = '''# {name}, on vfsbench_harbor's mirage environment
# (datasets/widesearch/convert.py writes it).
#
# In place of upstream's search and page-reading tools, which call
# ByteDance's internal APIs: a shell whose one way to the web is tvly,
# Mirage's Tavily CLI, at api.tavily.com. No Python machine; curl and wget
# refused. No services.
fakes: {{}}
workdir: /workspace
internet: [https://api.tavily.com]
secrets: [TAVILY_API_KEY]
workspace:
  machines: {{}}
  clis:
    tvly:
      cli: tvly
      machine: in_process
      config: {{api_key: '${{TAVILY_API_KEY}}'}}
  profiles:
    default:
      commands:
        curl: {{decision: deny, reason: the web is reached through tvly}}
        wget: {{decision: deny, reason: the web is reached through tvly}}
'''

TEST_SH = '''#!/usr/bin/env bash
# vfsbench_harbor:MirageVerifier grades this task; this script is not run.
echo "grade this task with --verifier vfsbench_harbor:MirageVerifier" >&2
exit 1
'''


def norm_column(col: str) -> str:
    """Upstream's src/utils/utils.py:norm_column."""
    return col.strip().lower().replace(" ", "")


def cell(value: str) -> str:
    # shortcut: a Markdown row holds no line break or `|`, and upstream's
    # parser has no escape for either; such gold cells cannot round-trip.
    return " ".join(value.replace("|", " ").splitlines())


def table(gold: str, required: list[str]) -> str:
    """The gold CSV's required columns, first of each name, as Markdown."""
    rows = list(csv.reader(io.StringIO(gold.removeprefix("\ufeff"))))
    first = {}
    for i, name in enumerate(rows[0]):
        first.setdefault(norm_column(name), i)
    columns = [first[r] for r in required]
    lines = [
        "| " + " | ".join(cell(row[i]) for i in columns) + " |" for row in rows
    ]
    lines.insert(1, "|" + " --- |" * len(columns))
    return "\n".join(lines) + "\n"


def solve_sh(markdown: str) -> str:
    if EOF in markdown.splitlines():
        raise SystemExit(f"a gold line reads {EOF}")
    return (f"#!/usr/bin/env bash\n# The gold table (convert.py).\n"
            f"cat > {RESULT} <<'{EOF}'\n{markdown}{EOF}\n")


def head(checkout: Path) -> str:
    return subprocess.run(["git", "rev-parse", "HEAD"],
                          cwd=checkout,
                          capture_output=True,
                          text=True,
                          check=True).stdout.strip()


def sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def verified_tasks(tasks: list[dict]) -> list[tuple[dict, str]]:
    """Each kept English task as the audit corrected it: (widesearch.jsonl
    item, gold CSV)."""
    removed = json.loads(
        (HERE /
         "graders/verified.json").read_text(encoding="utf-8"))["removed"]
    made = []
    for task in tasks:
        name = task["instance_id"]
        if not name.startswith("ws_en_") or name in removed:
            continue
        edits = verified.load_edits(name)
        if edits is None:
            raise SystemExit(f"{name}: no graders/verified/edits/{name}.json")
        if edits.get("pending"):
            raise SystemExit(f"{name}: its edits have gold pending")
        made.append(
            verified.build(task, DATA / "widesearch_gold" / f"{name}.csv",
                           edits))
    return made


def job_yaml(names: list[str]) -> str:
    return "\n".join([
        f"# The {len(names)} WideSearch-Verified tasks.",
        "# From vfs-bench-2/, after datasets/widesearch/download.py:",
        "#   TAVILY_API_KEY=... JUDGE_API_KEY=... \\",
        "#   uv run --project formats/harbor harbor run \\",
        "#     -c datasets/widesearch/harbor/job.yaml -a nop",
        "environment:",
        "  import_path: vfsbench_harbor:MirageEnvironment",
        "verifier:",
        "  import_path: vfsbench_harbor:MirageVerifier",
        "tasks:",
        *(f"  - path: datasets/widesearch/{n}/harbor" for n in names),
    ]) + "\n"


def expected() -> dict[str, tuple[str, bool]]:
    """Every file this script writes, by path under datasets/widesearch/:
    (text, executable)."""
    commit, data = head(STATE / "upstream"), head(DATA)
    with (DATA / "widesearch.jsonl").open(encoding="utf-8") as f:
        tasks = [json.loads(line) for line in f if line.strip()]
    files, manifest, lines = {}, {}, []
    for item, gold in verified_tasks(tasks):
        name = item["instance_id"]
        line = json.dumps(item, ensure_ascii=False)
        lines.append(line + "\n")
        files[f"graders/verified/data/widesearch_gold/{name}.csv"] = (gold,
                                                                      False)
        required = json.loads(item["evaluation"])["required"]
        out = f"{name}/"
        files[out + "harbor/instruction.md"] = (item["query"].rstrip("\n") +
                                                "\n" + OVERLAY, False)
        files[out + "harbor/task.toml"] = (TASK_TOML.format(
            name=name,
            language=item["language"],
            commit=commit,
            data=data,
            verifier_timeout=VERIFIER_TIMEOUT,
            agent_timeout=AGENT_TIMEOUT), False)
        files[out + "harbor/environment/mirage.yaml"] = (
            "workspace: ../../workspace\n", False)
        files[out + "harbor/tests/test.sh"] = (TEST_SH, True)
        files[out + "harbor/solution/solve.sh"] = (solve_sh(
            table(gold, required)), True)
        files[out +
              "workspace/workspace.yaml"] = (WORKSPACE_YAML.format(name=name),
                                             False)
        manifest[name] = {
            "inputs": [RESULT],
            "gold_sha256": sha256(gold),
            "task_sha256": sha256(line),
        }
    files["graders/verified/data/widesearch.jsonl"] = ("".join(lines), False)
    files["graders/manifest.json"] = (json.dumps(manifest, indent=1) + "\n",
                                      False)
    files["graders/upstream.json"] = (
        json.dumps({
            "commit": commit,
            "data": data
        }, indent=1) + "\n", False)
    files["harbor/job.yaml"] = (job_yaml(list(manifest)), False)
    return files


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    files = expected()
    problems = []
    for rel, (text, executable) in files.items():
        path = HERE / rel
        data = text.encode("utf-8")
        if args.check:
            if not path.is_file():
                problems.append(f"{rel} is missing")
            elif path.read_bytes() != data:
                problems.append(f"{rel} differs")
            elif executable and not path.stat().st_mode & 0o100:
                problems.append(f"{rel} is not executable")
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.is_file() or path.read_bytes() != data:
            path.write_bytes(data)
        if executable:
            path.chmod(0o755)
    tasks = {rel.split("/")[0] for rel in files if rel.startswith("ws_")}
    for folder in sorted(HERE.glob("ws_*")):
        if folder.name not in tasks:
            problems.append(f"{folder.name}/ is not a task")
            continue
        for path in sorted(folder.rglob("*")):
            rel = path.relative_to(HERE).as_posix()
            if path.is_file() and rel not in files:
                problems.append(f"{rel} is not written here")
    gold = HERE / "graders/verified/data/widesearch_gold"
    for path in sorted(gold.glob("*")) if gold.is_dir() else []:
        rel = path.relative_to(HERE).as_posix()
        if rel not in files:
            problems.append(f"{rel} is not written here")
    for problem in problems:
        print(f"FAIL {problem}")
    status = "FAIL" if problems else ("ok" if args.check else "written")
    print(f"{status}: {len(tasks)} tasks")
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
