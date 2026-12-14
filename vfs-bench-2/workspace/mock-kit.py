"""Materialize only the Prisma mock sources used by V2's existing fixtures.

Mirage main uses simworld's SQL schemas. Keep the mock data format pinned
independently of the Mirage workspace and verifier runtime.
"""
import io
import subprocess
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REVISION = "f7ad7b4c59e7e65c48d0e6b1daa2124554d9516f"
SOURCES = ("LICENSE", "integ/server/kit/typescript", "integ/server/gws",
           "integ/server/slack", "integ/prisma/gws.prisma")


def main():
    git = ["git", "-C", str(ROOT / "submodule/mirage")]
    if subprocess.run([*git, "cat-file", "-e", REVISION]).returncode:
        # A shallow submodule may not include this ancestor.
        subprocess.run([*git, "fetch", "--depth=1", "origin", REVISION],
                       check=True)
    archive = subprocess.check_output([*git, "archive", REVISION, *SOURCES])
    with tarfile.open(fileobj=io.BytesIO(archive)) as source:
        source.extractall(ROOT / "state/mock-kit", filter="data")


if __name__ == "__main__":
    main()
