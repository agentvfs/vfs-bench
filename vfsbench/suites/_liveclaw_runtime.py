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
CLAW_EVAL_REVISION = "f39fbf5750c3fd368ac76a59ff8dd08883fbb088"
REPOSITORY = "https://github.com/agentvfs/vfs-bench.git"
REQUIRED = (
    "workspace/fakes.ts",
    "node_modules/yaml",
    "submodule/mirage/typescript/packages/core/dist/index.js",
    "submodule/mirage/typescript/packages/node/dist/index.js",
)


def ready(root, suite="liveclawbench"):
    marker = ("state/liveclawbench/src/mock-platform/node_modules"
              if suite == "liveclawbench" else
              "datasets/claweval/graders/port/registry.ts")
    members = (*REQUIRED, marker)
    if suite == "claweval":
        members += ("node_modules/croner", )
    # The pinned runtime snapshots carry Kit under Mirage. Current local
    # checkouts build the compatible mocks separately from the terminal.
    if (root / "workspace/mock-kit.py").is_file():
        members += ("node_modules/.bin/tsx",
                    "state/mock-kit/integ/generated/gws/index.js",
                    "state/mock-kit/integ/server/kit/typescript/index.ts")
    else:
        members += ("submodule/mirage/integ/node_modules/.bin/tsx",
                    "submodule/mirage/integ/generated/gws/index.js")
    return all((root / member).exists() for member in members)


def location(config, dataset, suite="liveclawbench"):
    key = "liveclaw" if suite == "liveclawbench" else suite
    explicit = config.suite_options.get(key + "_root") or os.getenv(
        "VFSBENCH_" + key.upper() + "_ROOT")
    if explicit:
        return Path(explicit).expanduser().resolve(), False
    checkout = _checkout(Path(__file__).resolve())
    if checkout and ready(checkout / "vfs-bench-2", suite):
        return checkout / "vfs-bench-2", False
    cache = Path(dataset._cache_dir or os.environ.get("XDG_CACHE_HOME")
                 or Path.home() / ".cache")
    revision = CLAW_EVAL_REVISION if suite == "claweval" else REVISION
    return (cache / "vfsbench" / suite / revision /
            "vfs-bench-2").resolve(), True


def status(config, dataset, suite="liveclawbench"):
    root, managed = location(config, dataset, suite)
    if ready(root, suite) and (not managed or
                               (root.parent / ".ready").is_file()):
        return "available", "Local Kit services and deterministic verifier"
    if not managed:
        return "needs providers", f"Incomplete {suite} runtime at {root}"
    if dataset.local_files_only:
        return "needs providers", f"Missing cached runtime at {root}"
    commands = ("git", "pnpm", "cargo") + (
        ("bun", ) if suite == "liveclawbench" else ())
    missing = [cmd for cmd in commands if not shutil.which(cmd)]
    if missing:
        return "needs providers", "Install build tools: " + ", ".join(missing)
    return "available", "First start installs the pinned local mocks"


def provision(config, dataset, suite="liveclawbench"):
    root, managed = location(config, dataset, suite)
    available, reason = status(config, dataset, suite)
    if available != "available":
        raise RuntimeError(reason)
    if not managed:
        return root
    revision = CLAW_EVAL_REVISION if suite == "claweval" else REVISION
    checkout = root.parent
    checkout.mkdir(parents=True, exist_ok=True)
    marker = checkout / ".ready"
    lock = checkout / ".install.lock"
    with lock.open("a") as stream:
        fcntl.flock(stream, fcntl.LOCK_EX)
        if marker.is_file() and ready(root, suite):
            return root
        if dataset.local_files_only:
            raise RuntimeError(f"Incomplete cached {suite} runtime at {root}")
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
                        f"{suite} setup failed at {args[0]}. See {log}"
                    ) from exc

            run("git", "init", "--quiet")
            run("git", "config", "remote.origin.url", REPOSITORY)
            run("git", "config", "remote.origin.promisor", "true")
            run("git", "config", "remote.origin.partialclonefilter",
                "blob:none")
            run("git", "sparse-checkout", "set", "vfs-bench-2/workspace",
                "vfs-bench-2/submodule", "vfs-bench-2/formats/harbor",
                f"vfs-bench-2/datasets/{suite}")
            run("git", "fetch", "--depth=1", "--filter=blob:none", "origin",
                revision)
            run("git", "checkout", "--quiet", "--detach", revision)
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
            if suite == "liveclawbench":
                run(sys.executable, "-I",
                    str(root / "datasets/liveclawbench/download.py"))
        if not ready(root, suite):
            raise RuntimeError(f"Incomplete {suite} install. See {log}")
        marker.touch()
        return root
