import asyncio
import json
import os
import posixpath
import re
import shutil
import sys
from contextlib import asynccontextmanager
from functools import partial
from pathlib import Path

from ..environment import TrialEnvironment
from ..utils import copy_trial_file, run_file_io
from ..verifier import SuiteVerifier, grader_slots

MAX_PREDICTION_BYTES = 20 * 1024 * 1024
TOOLS = """Read the files in /workspace. Write /output/prediction.csv.
The offline Python workbench includes pandas, NumPy, PyArrow, sqlite3, PyMuPDF,
pypdf, Pillow and OpenCV. Write scripts and scratch files in /output or /tmp.
"""

VIDEO_TOOLS = """Read the original briefing with OpenCV or run
python3 /opt/dataspace/video.py /workspace/video/briefing.mp4 SECONDS
to read text from a frame using local Chinese and English OCR. Add
--image /output/frame.png to save the frame for inspection.
"""
VIDEO_PACKAGES = ("tesseract-ocr", "tesseract-ocr-chi-sim",
                  "tesseract-ocr-eng")


def evaluator():
    packaged = Path(__file__).parent / "vendor/dataspace/evaluate.py"
    if packaged.is_file():
        return packaged
    return (Path(__file__).resolve().parents[2] /
            "vfs-bench-2/datasets/dataspace/graders/reference/evaluate.py")


def stage(task, run):
    context = run / "context"
    context.mkdir()
    for asset in task.manifest["source_assets"]:
        name = asset["target"]
        source = task.file(name)
        relative = Path(name).relative_to("context")
        target = context / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
    (run / "output").mkdir()
    workbench = run / "workbench"
    workbench.mkdir()
    guide = TOOLS
    if task.manifest.get("video_briefing"):
        shutil.copyfile(
            Path(__file__).parent / "vendor/dataspace_video.py",
            workbench / "video.py")
        guide += VIDEO_TOOLS
    (workbench / "TOOLS.md").write_text(guide)
    return guide


def references(task, private):
    upstream = task.upstream_id
    if not re.fullmatch(r"task_[0-9]+", upstream):
        raise ValueError("Invalid DataSpace task id")
    config = private / "configs" / (upstream + ".json")
    gold = private / "gold" / upstream / "gold.csv"
    out = private / "predictions" / upstream / "prediction.csv"
    for path in (config, gold, out):
        path.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(task.file("verifier/config.json"), config)
    shutil.copyfile(task.file("verifier/gold.csv"), gold)
    return out


async def freeze(view, private, output):
    out = await run_file_io(references, view.task, private)
    path = "/output/prediction.csv"
    native = output / "prediction.csv"
    if native.is_symlink():
        # A native link can appear in Mirage's namespace without being
        # followable there. Resolve only its text against the virtual mount.
        try:
            link = os.readlink(native)
        except FileNotFoundError:
            return
        target_path = posixpath.normpath(posixpath.join("/output", link))
        info = None
    else:
        try:
            info = await view.stat(path, nofollow=True)
        except FileNotFoundError:
            return
        target_path = path
    if info is None or info.type == "symlink":
        try:
            target = await view.stat(target_path)
        except (FileNotFoundError, NotADirectoryError):
            return
        config = private / "configs"
        out.symlink_to(config / (view.task.upstream_id +
                                 ".json") if target.type == "file" else config)
    elif info.type != "file":
        out.mkdir()
    elif info.size is not None and info.size > MAX_PREDICTION_BYTES:
        with out.open("wb") as stream:
            stream.truncate(info.size)
    else:
        size = await copy_trial_file(view,
                                     path,
                                     out,
                                     limit=MAX_PREDICTION_BYTES)
        if size > MAX_PREDICTION_BYTES:
            # The upstream CSV grader rejects oversized files by their size.
            with out.open("wb") as stream:
                stream.truncate(MAX_PREDICTION_BYTES + 1)


async def grade(view, *, run):
    from tempfile import TemporaryDirectory

    async with grader_slots():
        with TemporaryDirectory(dir=run) as directory:
            root = Path(directory)
            await freeze(view, root, run / "output")
            proc = await asyncio.create_subprocess_exec(
                sys.executable,
                "-I",
                str(evaluator()),
                "--prediction-root",
                str(root / "predictions"),
                "--gold-root",
                str(root / "gold"),
                "--config-root",
                str(root / "configs"),
                "--output",
                str(root / "result.json"),
                env={"TZ": "UTC"},
                stdout=asyncio.subprocess.DEVNULL,
                stderr=asyncio.subprocess.PIPE)
            try:
                async with asyncio.timeout(
                        view.task.manifest["verifier_timeout_sec"]):
                    _, error = await proc.communicate()
            finally:
                if proc.returncode is None:
                    proc.kill()
                    await proc.wait()
            if proc.returncode:
                raise RuntimeError(error.decode(errors="replace"))
            result, = json.loads((root / "result.json").read_bytes())["tasks"]
            return dict(reward=result["score"], evaluation=result)


@asynccontextmanager
async def prepare(task, config, run):
    guide = await asyncio.to_thread(stage, task, run)
    mounts = {
        prefix:
        dict(vfs="disk",
             mode=mode,
             read="fresh",
             config=dict(root=str(run / directory)))
        for prefix, directory, mode in (("/workspace", "context", "read"),
                                        ("/opt/dataspace", "workbench",
                                         "read"), ("/output", "output",
                                                   "exec"))
    }
    yield TrialEnvironment(
        workspace={"mounts": mounts},
        instructions=guide,
        system_packages=VIDEO_PACKAGES
        if task.manifest.get("video_briefing") else (),
        python_packages=("opencv-python-headless==4.13.0.92", ),
        verifier=SuiteVerifier(partial(grade, run=run)))
