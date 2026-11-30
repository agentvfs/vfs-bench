---
license: mit
configs:
- config_name: default
  data_files:
  - split: test
    path: index.jsonl
---

# DataSpace for vfsbench

This release contains the 46 DataSpace tasks ported in vfs-bench-2. They ask the agent to answer a question using files in a read-only `/workspace` and write a CSV to `/output/prediction.csv`. The 14 other public tasks require information from video frames. [Upstream dataset](https://huggingface.co/datasets/HKUSTDial/DataSpace/tree/96be19257d7aa251dbce4771d46a26fc36f6dc52) · [Task selection](../../vfs-bench-2/datasets/dataspace/README.md)

Listing tasks reads the index. Starting a trial resolves each input by SHA-256 from the local source tree, the cache, or a range read of its member in the pinned upstream ZIP. The dataset directory can be uploaded directly to a Hugging Face dataset repository. The workbench uses Microsandbox for CPython and includes pandas, PyArrow, SQLite, PyMuPDF, Pillow and OpenCV. The first start builds or reuses its dependency snapshot.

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

The controller runs the upstream CSV evaluator in a separate Python process with the frozen prediction, task configuration and gold CSV. The configuration and gold stay outside the agent workspace. All 46 tasks have verified gold outputs. Eleven include analytical reference scripts for Harbor's oracle agent. The other 35 support agent runs and grading against gold. Through Harbor, all 11 reference scripts earned 1 and all 46 untouched trials earned 0.

To reproduce the release, run the v2 DataSpace downloader, then `python scripts/datasets/dataspace/export.py --check` from the repository root. [Evaluator source](https://github.com/HKUSTDial/DataSpace/tree/6491caa4c70cc06cacb6103ba73cefb00746abfe)
