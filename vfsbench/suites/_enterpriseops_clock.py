import json
from datetime import UTC, datetime
from pathlib import Path

from mirage.machine.constants import faketime_env
from mirage.utils.clock import ShiftedClock, SystemClock, run_with_system_clock

from ._woocommerce_store import docker

# Debian bookworm's amd64 build also runs on the newer pinned gym images.
LIBFAKETIME = {
    "url": ("https://deb.debian.org/debian/pool/main/f/faketime/"
            "libfaketime_0.9.10-2.1_amd64.deb"),
    "size":
    47288,
    "sha256":
    "b09481e7690680966005330c3f907bba4b5eefc35e1faaea4783cc55655d1150",
}

SCENARIO_DATES = {
    # These requests were exported after the meeting they ask to schedule.
    "task_20251225_130546_796_4d9df647_7e32b59a": "2025-12-03",
    "task_20260106_132019_309_bca89e7d_5ae689d9": "2026-01-02",
}


def scenario_clock(task_id):
    _, day, time, *_ = task_id.split("_")
    when = datetime.strptime(day + time, "%Y%m%d%H%M%S").replace(tzinfo=UTC)
    if day := SCENARIO_DATES.get(task_id):
        when = datetime.combine(
            datetime.fromisoformat(day).date(), when.timetz())
    return ShiftedClock.starting(SystemClock(), when.timestamp())


async def launch(container, image, offline, clock, package, *, email=False):
    # Preserve the original entrypoint, command, user and private network.
    rc, raw = await docker("image",
                           "inspect",
                           "--format",
                           "{{json .Config}}",
                           image,
                           check=False)
    if rc:
        if offline:
            raise RuntimeError(f"Simulator image unavailable offline: {image}")
        await docker("pull", "--platform", "linux/amd64", image)
        _, raw = await docker("image", "inspect", "--format",
                              "{{json .Config}}", image)
    config = json.loads(raw)
    command = [*(config.get("Entrypoint") or []), *(config["Cmd"] or [])]
    library = ("/tmp/vfsbench-clock/usr/lib/x86_64-linux-gnu/"
               "faketime/libfaketime.so.1")

    async def environment():
        return faketime_env(library, {})

    env = await run_with_system_clock(clock, environment())
    # All native processes use the same offset, including containers whose
    # startup is delayed by fixture loading or a simultaneous image pull.
    env["FAKETIME"] = f"{clock.offset:+.3f}"
    preload = env.pop("LD_PRELOAD")
    flags = [
        arg for key, value in env.items()
        for arg in ("--env", f"{key}={value}")
    ]
    # Extract as the image user before enabling the preload for the service.
    bootstrap = ('dpkg-deb -x /tmp/vfsbench-clock.deb /tmp/vfsbench-clock && '
                 'export LD_PRELOAD="$1${LD_PRELOAD:+:$LD_PRELOAD}" && '
                 'shift && exec "$@"')
    if email:
        bootstrap = "python /app/vfsbench_mime.py && " + bootstrap
    await docker("create", "--pull=never", "--platform", "linux/amd64",
                 "--network", "none", "--name", container, *flags,
                 "--entrypoint", "/bin/sh", image, "-c", bootstrap,
                 "vfsbench-clock", preload, *command)
    await docker("cp", str(package), container + ":/tmp/vfsbench-clock.deb")
    if email:
        source = Path(__file__).with_name("_enterpriseops_mail.py")
        await docker("cp", str(source), container + ":/app/vfsbench_mime.py")
    await docker("start", container)
