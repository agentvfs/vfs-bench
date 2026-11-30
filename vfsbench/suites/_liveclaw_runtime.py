import fcntl
import os
import shutil
import subprocess
import sys
from pathlib import Path

from nodejs_wheel.executable import ROOT_DIR

from ..dataset import _checkout

NODE = Path(ROOT_DIR) / "bin/node"
REVISION = "f3ea14172fc945ec6b738236648392ac4942e55f"
REPOSITORY = "https://github.com/agentvfs/vfs-bench.git"
REQUIRED = (
    "workspace/fakes.ts",
    "node_modules/yaml",
    "submodule/mirage/integ/node_modules/.bin/tsx",
    "submodule/mirage/integ/generated/gws/index.js",
    "submodule/mirage/typescript/packages/core/dist/index.js",
    "submodule/mirage/typescript/packages/node/dist/index.js",
    "state/liveclawbench/src/mock-platform/node_modules",
)


def ready(root):
    return all((root / member).exists() for member in REQUIRED)


def location(config, dataset):
    explicit = config.suite_options.get("liveclaw_root") or os.getenv(
        "VFSBENCH_LIVECLAW_ROOT")
    if explicit:
        return Path(explicit).expanduser().resolve(), False
    checkout = _checkout(Path(__file__).resolve())
    if checkout and ready(checkout / "vfs-bench-2"):
        return checkout / "vfs-bench-2", False
    cache = Path(dataset._cache_dir or os.environ.get("XDG_CACHE_HOME")
                 or Path.home() / ".cache")
    return (cache / "vfsbench/liveclawbench" / REVISION /
            "vfs-bench-2").resolve(), True


def status(config, dataset):
    root, managed = location(config, dataset)
    if ready(root) and (not managed or (root.parent / ".ready").is_file()):
        return "available", "Local Kit services and deterministic verifier"
    if not managed:
        return "needs providers", f"Incomplete LiveClawBench runtime at {root}"
    if dataset.local_files_only:
        return "needs providers", f"Missing cached runtime at {root}"
    missing = [
        cmd for cmd in ("git", "pnpm", "bun", "cargo") if not shutil.which(cmd)
    ]
    if missing:
        return "needs providers", "Install build tools: " + ", ".join(missing)
    return "available", "First start installs the pinned local mocks"


def provision(config, dataset):
    root, managed = location(config, dataset)
    available, reason = status(config, dataset)
    if available != "available":
        raise RuntimeError(reason)
    if not managed:
        return root
    checkout = root.parent
    checkout.mkdir(parents=True, exist_ok=True)
    marker = checkout / ".ready"
    lock = checkout / ".install.lock"
    with lock.open("a") as stream:
        fcntl.flock(stream, fcntl.LOCK_EX)
        if marker.is_file() and ready(root):
            return root
        if dataset.local_files_only:
            raise RuntimeError(
                f"Incomplete cached LiveClawBench runtime at {root}")
        # Keep the installation at its final path. Generated clients and pnpm
        # links can retain absolute paths. A failed step can be retried here.
        env = {
            **os.environ, "PATH":
            str(NODE.parent) + os.pathsep + os.environ["PATH"]
        }
        log = checkout / "install.log"
        with log.open("wb") as output:

            def run(*args, cwd=checkout):
                try:
                    subprocess.run(args,
                                   cwd=cwd,
                                   env=env,
                                   check=True,
                                   stdin=subprocess.DEVNULL,
                                   stdout=output,
                                   stderr=subprocess.STDOUT)
                except subprocess.CalledProcessError as exc:
                    raise RuntimeError(
                        f"LiveClawBench setup failed at {args[0]}. See {log}"
                    ) from exc

            run("git", "init", "--quiet")
            run("git", "config", "remote.origin.url", REPOSITORY)
            run("git", "config", "remote.origin.promisor", "true")
            run("git", "config", "remote.origin.partialclonefilter",
                "blob:none")
            run("git", "sparse-checkout", "set", "vfs-bench-2/workspace",
                "vfs-bench-2/submodule", "vfs-bench-2/formats/harbor",
                "vfs-bench-2/datasets/liveclawbench")
            run("git", "fetch", "--depth=1", "--filter=blob:none", "origin",
                REVISION)
            run("git", "checkout", "--quiet", "--detach", REVISION)
            run("git", "submodule", "update", "--init", "--depth=1", "--",
                "vfs-bench-2/submodule/mirage")
            mirage = root / "submodule/mirage"
            ts = mirage / "typescript"
            run("pnpm", "install", "--frozen-lockfile", cwd=ts)
            run("pnpm",
                "--filter",
                "@struktoai/mirage-core",
                "--filter",
                "@struktoai/mirage-node",
                "build",
                cwd=ts)
            run("pnpm", "install", "--frozen-lockfile", cwd=root)
            integ = mirage / "integ"
            run(str(integ / "node_modules/.bin/prisma"),
                "generate",
                "--schema",
                "prisma/gws.prisma",
                cwd=integ)
            run(sys.executable, "-I",
                str(root / "datasets/liveclawbench/download.py"))
        if not ready(root):
            raise RuntimeError(f"Incomplete LiveClawBench install. See {log}")
        marker.touch()
        return root
