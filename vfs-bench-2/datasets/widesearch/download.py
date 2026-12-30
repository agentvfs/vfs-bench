"""Download WideSearch at its pinned commits, and its evaluator's environment.

    python3 -I datasets/widesearch/download.py

WideSearch's code (ByteDance-Seed/WideSearch, MIT) and its data
(ByteDance-Seed/WideSearch on Hugging Face, CC0-1.0) live apart. This
clones the code at ``COMMIT`` into ``state/widesearch/upstream/`` and the
data at ``DATA_REVISION`` into ``state/widesearch/data/`` (``widesearch.jsonl``
and the gold tables, ``widesearch_gold/<instance_id>.csv``), and installs the
code's locked dependencies into ``state/widesearch/venv/``, which
graders/index.ts grades with. Then it runs convert.py, which writes the
tasks here and the gold they are graded on (``graders/verified/data/``, and
each task's ``solve.sh``), which are not committed.
"""
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATE = ROOT / "state" / "widesearch"
REPO = "https://github.com/ByteDance-Seed/WideSearch.git"
COMMIT = "9825ba7b140b71d81b364793f86dabe4cfed6749"
DATA = "https://huggingface.co/datasets/ByteDance-Seed/WideSearch"
DATA_REVISION = "6531a7e5b497d44c8912407e0cb3dc95bd98cc09"


def git(*args: str, cwd: Path) -> str:
    return subprocess.run(["git", *args],
                          cwd=cwd,
                          check=True,
                          capture_output=True,
                          text=True).stdout.strip()


def pin(url: str, commit: str, checkout: Path) -> None:
    """Clone url into checkout, at commit, and refuse local changes."""
    if not (checkout / ".git").is_dir():
        subprocess.run(["git", "clone", "--no-checkout", url,
                        str(checkout)],
                       check=True)
    if subprocess.run(["git", "cat-file", "-e", f"{commit}^{{commit}}"],
                      cwd=checkout).returncode != 0:
        git("fetch", "origin", commit, cwd=checkout)
    git("checkout", "--detach", "--force", commit, cwd=checkout)
    if git("rev-parse", "HEAD", cwd=checkout) != commit:
        raise SystemExit(f"{checkout} is not at {commit}")
    if git("status", "--porcelain", cwd=checkout):
        raise SystemExit(f"{checkout} has local changes")


def main() -> int:
    STATE.mkdir(parents=True, exist_ok=True)
    pin(REPO, COMMIT, STATE / "upstream")
    pin(DATA, DATA_REVISION, STATE / "data")
    subprocess.run([
        "uv", "--no-config", "sync", "--locked", "--project",
        str(STATE / "upstream")
    ],
                   env={
                       **os.environ, "UV_PROJECT_ENVIRONMENT":
                       str(STATE / "venv")
                   },
                   check=True)
    print(f"widesearch at {COMMIT}, data at {DATA_REVISION}, in {STATE}")
    return subprocess.run([
        sys.executable, "-I",
        str(Path(__file__).resolve().parent / "convert.py")
    ]).returncode


if __name__ == "__main__":
    raise SystemExit(main())
