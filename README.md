<h1 align="center">
  <a href="https://agentvfs.org/benchmark/vfs-bench-1">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/vfs-bench-header-dark.png">
      <img src="assets/vfs-bench-header-light.png" width="100%" alt="VFS-Bench" />
    </picture>
  </a>
</h1>

<p align="center">
    <a href="https://agentvfs.org" alt="Website">
        <img src="https://img.shields.io/badge/website-agentvfs.org-0C0C0C?labelColor=F0ECE2" /></a>
    <a href="https://agentvfs.org/benchmark/vfs-bench-1/leaderboard" alt="Leaderboard">
        <img src="https://img.shields.io/badge/vfs--bench_1.0-leaderboard-0C0C0C?labelColor=F0ECE2" /></a>
    <a href="https://agentvfs.org/blogs/agentvfs-1" alt="Blog">
        <img src="https://img.shields.io/badge/blog-AgentVFS-0C0C0C?labelColor=F0ECE2" /></a>
    <a href="https://agentvfs.org/vfs" alt="VFS.md">
        <img src="https://img.shields.io/badge/spec-VFS.md-0C0C0C?labelColor=F0ECE2" /></a>
    <br/>
    <a href="https://github.com/strukto-ai/mirage" alt="Built on Mirage">
        <img src="https://img.shields.io/badge/built_on-Mirage-0C0C0C?labelColor=F0ECE2" /></a>
    <a href="https://github.com/agentvfs/vfs-bench/blob/main/LICENSE" alt="License">
        <img src="https://img.shields.io/badge/license-MIT-0C0C0C?labelColor=F0ECE2" /></a>
    <a href="https://discord.gg/u8BPQ65KsS" alt="Discord">
        <img src="https://img.shields.io/badge/discord-join-0C0C0C?labelColor=F0ECE2&logo=discord&logoColor=0C0C0C" /></a>
</p>

VFS-Bench runs agent benchmarks in a simulated terminal. Each task keeps its
original instruction, data and grader.

- **Virtual filesystem interface.** Every service is a mount, read with `ls`, `grep` and `jq`.
- **Virtualize everything.** MCP tools become CLIs, and services, clock and network are the task's own.
- **Simulated terminal environment.** The agent's one tool is a shell.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/agentvfs-overview-dark.png">
    <img src="assets/agentvfs-overview-light.png" alt="An agent's shell commands pass through policies to a virtual filesystem, VFS.md and virtual CLIs, which reach external services such as email, Google Drive, Canvas, Slack, GitHub and Notion" width="100%">
  </picture>
</p>

## Quickstart

```sh
git submodule update --init vfs-bench-2/submodule/mirage
pip install ./vfs-bench-2/submodule/mirage/python .
```

```python
from vfsbench import Toolathlon

# W&B is a mount
async with Toolathlon().get_task("wandb-best-score").start() as trial:
    result = await trial.workspace.shell("ls /wandb/mluo/deepscaler-1.5b")
    print(await result.stdout_str())
    verdict = await trial.verify()
```

```python
from vfsbench import ComplexMCP

# each MCP tool is a CLI
async with ComplexMCP().get_task("good-morning-paisley").start() as trial:
    result = await trial.workspace.shell("light-system now")
    print(await result.stdout_str())
    verdict = await trial.verify()
```

[Package guide](docs/vfsbench.md) · [Dataset format](docs/datasets.md) · [Changelog](CHANGELOG.md) · [Notebook](examples/complexmcp_colab.ipynb)

## Services

|  | Services |
| --- | --- |
| **Files and Documents** | <img src="assets/icons/local-files.svg" width="20" height="20" alt="Local files" title="Local files" />  <img src="assets/icons/google-drive.svg" width="20" height="20" alt="Google Drive" title="Google Drive" />  <img src="assets/icons/google-sheets.svg" width="20" height="20" alt="Google Sheets" title="Google Sheets" />  <img src="assets/icons/excel.svg" width="20" height="20" alt="Excel" title="Excel" />  <img src="assets/icons/word.svg" width="20" height="20" alt="Word" title="Word" />  <img src="assets/icons/powerpoint.svg" width="20" height="20" alt="PowerPoint" title="PowerPoint" />  <img src="assets/icons/pdf.svg" width="20" height="20" alt="PDF" title="PDF" /> |
| **Messaging and Work** | <img src="assets/icons/email.svg" width="20" height="20" alt="Email" title="Email" />  <img src="assets/icons/google-workspace.svg" width="20" height="20" alt="Google Workspace" title="Google Workspace" />  <img src="assets/icons/slack.svg" width="20" height="20" alt="Slack" title="Slack" />  <img src="assets/icons/notion.svg" width="20" height="20" alt="Notion" title="Notion" />  <img src="assets/icons/airtable.svg" width="20" height="20" alt="Airtable" title="Airtable" />  <img src="assets/icons/google-calendar.svg" width="20" height="20" alt="Google Calendar" title="Google Calendar" />  <img src="assets/icons/google-forms.svg" width="20" height="20" alt="Google Forms" title="Google Forms" />  <img src="assets/icons/canvas.svg" width="20" height="20" alt="Canvas" title="Canvas" /> |
| **Code and ML** | <img src="assets/icons/github.svg" width="20" height="20" alt="GitHub" title="GitHub" />  <img src="assets/icons/git.svg" width="20" height="20" alt="Git" title="Git" />  <img src="assets/icons/hugging-face.svg" width="20" height="20" alt="Hugging Face" title="Hugging Face" />  <img src="assets/icons/weights-biases.svg" width="20" height="20" alt="Weights & Biases" title="Weights & Biases" />  <img src="assets/icons/kubernetes.svg" width="20" height="20" alt="Kubernetes" title="Kubernetes" />  <img src="assets/icons/context7.svg" width="20" height="20" alt="Context7" title="Context7" /> |
| **Databases and Cloud** | <img src="assets/icons/mongodb.svg" width="20" height="20" alt="MongoDB" title="MongoDB" />  <img src="assets/icons/snowflake.svg" width="20" height="20" alt="Snowflake" title="Snowflake" />  <img src="assets/icons/google-cloud.svg" width="20" height="20" alt="Google Cloud" title="Google Cloud" />  <img src="assets/icons/memory.svg" width="20" height="20" alt="Memory" title="Memory" /> |
| **Search and Research** | <img src="assets/icons/web.svg" width="20" height="20" alt="Web" title="Web" />  <img src="assets/icons/browser.svg" width="20" height="20" alt="Browser" title="Browser" />  <img src="assets/icons/exa.svg" width="20" height="20" alt="Exa" title="Exa" />  <img src="assets/icons/oxylabs.svg" width="20" height="20" alt="Oxylabs" title="Oxylabs" />  <img src="assets/icons/arxiv.svg" width="20" height="20" alt="arXiv" title="arXiv" />  <img src="assets/icons/wikipedia.svg" width="20" height="20" alt="Wikipedia" title="Wikipedia" />  <img src="assets/icons/pubmed.svg" width="20" height="20" alt="PubMed" title="PubMed" />  <img src="assets/icons/google-scholar.svg" width="20" height="20" alt="Google Scholar" title="Google Scholar" />  <img src="assets/icons/duckduckgo.svg" width="20" height="20" alt="DuckDuckGo" title="DuckDuckGo" />  <img src="assets/icons/open-library.svg" width="20" height="20" alt="Open Library" title="Open Library" />  <img src="assets/icons/clinicaltrials-gov.svg" width="20" height="20" alt="ClinicalTrials.gov" title="ClinicalTrials.gov" />  <img src="assets/icons/met-museum.svg" width="20" height="20" alt="Met Museum" title="Met Museum" /> |
| **Commerce, Finance and Travel** | <img src="assets/icons/woocommerce.svg" width="20" height="20" alt="WooCommerce" title="WooCommerce" />  <img src="assets/icons/yahoo-finance.svg" width="20" height="20" alt="Yahoo Finance" title="Yahoo Finance" />  <img src="assets/icons/google-maps.svg" width="20" height="20" alt="Google Maps" title="Google Maps" />  <img src="assets/icons/openstreetmap.svg" width="20" height="20" alt="OpenStreetMap" title="OpenStreetMap" />  <img src="assets/icons/weather.svg" width="20" height="20" alt="Weather" title="Weather" />  <img src="assets/icons/national-parks.svg" width="20" height="20" alt="National Parks" title="National Parks" />  <img src="assets/icons/12306.svg" width="20" height="20" alt="12306" title="12306" />  <img src="assets/icons/whois.svg" width="20" height="20" alt="WHOIS" title="WHOIS" />  <img src="assets/icons/youtube.svg" width="20" height="20" alt="YouTube" title="YouTube" />  <img src="assets/icons/howtocook.svg" width="20" height="20" alt="HowToCook" title="HowToCook" /> |

## Repository

- [VFS-Bench 1.0](vfs-bench-1/README.md)
- [VFS-Bench 2.0](vfs-bench-2/README.md)
- [UI](ui/README.md) (Beta)

## Contributing

VFS-Bench is developed in the open. VFS-Bench 2.0 is where new work goes:
[`vfs-bench-2/`](vfs-bench-2/README.md) shows how a dataset is laid out and
run. To contribute a dataset or a Mirage backend, see
[agentvfs.org/contribution](https://agentvfs.org/contribution), or join the
[Discord](https://discord.gg/u8BPQ65KsS).

## Citation

If you find AgentVFS or VFS-Bench useful in your work, please cite it as
follows.

```bibtex
@misc{zhang2026agentvfs,
  title  = {AgentVFS: A Virtual Filesystem Interface for AI Agents},
  author = {Zhang, Zecheng and Li, Guohao and Xiao, Yuxin and He, Yuan and
            Shen, Qijia and Lai, Douglas and Qi, Zhenting and Bevilacqua, Alex and
            Huang, Xingyue and Song, Bowen and Xu, Yue and Zheng, Han and
            Qi, Fangfang and Li, Li and Nkemdilim, Tochukwu and
            Akinyemi, Stephen and Qu, Ao and Cidon, Asaf and You, Jiaxuan and
            Ying, Rex and Luan, Xiaofan and Tang, Siddon},
  year   = {2026},
  month  = oct,
  url    = {https://agentvfs.org/blogs/agentvfs-1}
}
```
