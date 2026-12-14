---
license: mit
configs:
- config_name: default
  data_files:
  - split: test
    path: index.jsonl
---

# DataSpace for vfsbench

This release contains all 60 public DataSpace tasks. They ask the agent to answer a question using files in a read-only `/workspace` and write a CSV to `/output/prediction.csv`. Twenty-eight tasks include a video briefing. The 14 that require information from it set `video_briefing` in their manifests and enable the OCR helper. [Upstream dataset](https://huggingface.co/datasets/HKUSTDial/DataSpace/tree/96be19257d7aa251dbce4771d46a26fc36f6dc52) · [Task selection](../../vfs-bench-2/datasets/dataspace/README.md)

Listing tasks reads the index. Starting a trial resolves each input by SHA-256 from the local source tree, the cache, or a range read of its member in the pinned upstream ZIP. The dataset directory can be uploaded directly to a Hugging Face dataset repository. The workbench uses Microsandbox for CPython and includes pandas, PyArrow, SQLite, PyMuPDF, Pillow and OpenCV. For a video briefing, run `python3 /opt/dataspace/video.py /workspace/video/briefing.mp4 3` inside the trial to read the visible text at three seconds. The video guest includes Tesseract and both language packs. The first start builds or reuses its dependency snapshot.

```python
from vfsbench import DataSpace

task = DataSpace()["fund-ytd-returns"]
async with task.start() as trial:
    print((await trial.exec("ls /workspace")).stdout)
```

```sh
vfsbench run dataspace --task fund-ytd-returns shell -c 'ls /workspace'
vfsbench-harbor export dataspace --output ./dataspace-job
harbor run -c ./dataspace-job/job.json
```

To prebuild the snapshot used by the video tasks, run this once while online.

```sh
vfsbench snapshot build --package opencv-python-headless==4.13.0.92 \
  --system-package tesseract-ocr --system-package tesseract-ocr-chi-sim \
  --system-package tesseract-ocr-eng
```

The controller runs the upstream CSV evaluator in a separate Python process with the frozen prediction, task configuration and gold CSV. The configuration and gold stay outside the agent workspace. The reviewed score also binds unique matching headers to their values. Reordering whole columns remains valid. See the [audit](../../scripts/datasets/dataspace/audit.py) for the two controls. All 60 tasks have verified gold outputs. Eleven include analytical reference scripts for Harbor's oracle agent. The other 49 support agent runs and grading against gold. Through Harbor, all 11 reference scripts earned 1 and the 46 original untouched trials earned 0. In the Python runner, each of the 14 video tasks returned readable text from its original recording, scored 0 with no output and scored 1 with the upstream gold CSV.

To reproduce the release, pass all 60 upstream IDs to the v2 downloader from the repository root. Then run `python scripts/datasets/dataspace/export.py --check` to compare all manifests and assets. [Evaluator source](https://github.com/HKUSTDial/DataSpace/tree/6491caa4c70cc06cacb6103ba73cefb00746abfe)

```sh
python vfs-bench-2/datasets/dataspace/download.py $(python -c 'from vfsbench import DataSpace; print(" ".join(t.upstream_id for t in DataSpace()))')
python scripts/datasets/dataspace/export.py --check
```
