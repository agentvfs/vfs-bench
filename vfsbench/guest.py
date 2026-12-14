"""Manage offline Microsandbox guests for trials and private verification."""

import asyncio
import tempfile
from pathlib import Path, PurePosixPath
from typing import Self
from uuid import uuid4

from .config import TrialConfig
from .snapshot import SNAPSHOT, build
from .types import CommandResult
from .verifier import grader_slots


async def _msb_result(*args: str) -> CommandResult:
    proc = await asyncio.create_subprocess_exec(
        "msb",
        *args,
        stdin=asyncio.subprocess.DEVNULL,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    try:
        output, error = await proc.communicate()
    except BaseException:
        if proc.returncode is None:
            proc.kill()
        await proc.wait()
        raise
    return CommandResult(output.decode(errors="replace"),
                         error.decode(errors="replace"), proc.returncode)


async def _msb(*args: str) -> None:
    result = await _msb_result(*args)
    if result.return_code:
        raise RuntimeError(f"msb {args[0]} failed ({result.return_code}): "
                           f"{result.stderr or result.stdout}")


async def restore_guest(config: TrialConfig, name: str) -> None:
    if config.snapshot == SNAPSHOT and config.auto_build_snapshot:
        await asyncio.to_thread(build, config.python_packages,
                                config.system_packages)
    await _msb("restore", "--no-net", "--name", name, "--cpus",
               str(config.cpus), "--memory", config.memory,
               config.guest_snapshot)


async def remove_guest(name: str) -> None:
    try:
        await _msb("remove", "--force", name)
    except RuntimeError as exc:
        if "not found" not in str(exc).lower():
            raise


class VerifierGuest:
    """An offline VM with verifier inputs and a fresh disk from the
    operator's snapshot."""

    def __init__(self, config: TrialConfig):
        self.config = config
        self.name = f"vfsbench-grade-{uuid4().hex}"
        self._slots = None

    async def __aenter__(self) -> Self:
        self._slots = grader_slots()
        await self._slots.acquire()
        try:
            await restore_guest(self.config, self.name)
        except BaseException:
            await self.__aexit__(None, None, None)
            raise
        return self

    async def __aexit__(self, *exc) -> None:
        try:
            await remove_guest(self.name)
        finally:
            self._slots.release()

    async def run(self, files: dict[str, bytes],
                  argv: list[str]) -> CommandResult:
        with tempfile.TemporaryDirectory() as directory:
            for name, contents in files.items():
                relative = PurePosixPath(name)
                if not relative.parts or relative.is_absolute(
                ) or ".." in relative.parts or "\\" in name:
                    raise ValueError(f"Invalid verifier input name: {name!r}")
                dest = Path(directory, *relative.parts)
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(contents)
            async with asyncio.timeout(self.config.timeout_sec or 120):
                await _msb("copy", "--quiet", directory,
                           f"{self.name}:/grading")
                return await _msb_result("exec", "--workdir", "/grading",
                                         "--no-stdin", self.name, "--", *argv)
