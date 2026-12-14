"""Index local and Hub releases and expose runnable tasks."""

from __future__ import annotations

import json
import re
from collections.abc import Iterable, Iterator, Sequence
from pathlib import Path
from typing import Self, overload

from .catalog import ReleaseFiles, _relative
from .runtime import Task


class Dataset(ReleaseFiles, Sequence[Task]):
    """An indexed local release directory or a single immutable revision on
    the Hub."""

    def __init__(
        self,
        root: str | Path | None = None,
        *,
        cache_dir: str | Path | None = None,
        local_files_only: bool = False,
    ):
        super().__init__(root,
                         cache_dir=cache_dir,
                         local_files_only=local_files_only)
        self._tasks: list[Task] = []
        self._by_id: dict[str, Task] = {}
        with (self.root / "index.jsonl").open(encoding="utf-8") as stream:
            for line in stream:
                row = json.loads(line)
                task_id = row["id"]
                if task_id in self._by_id:
                    raise ValueError(
                        f"Duplicate task ID in index.jsonl: {task_id!r}")
                _relative(row["manifest"])
                task = Task(task_id, row["upstream_id"], row, self)
                self._tasks.append(task)
                self._by_id[task_id] = task

    @classmethod
    def from_hub(
        cls,
        repo_id: str,
        *,
        revision: str = "main",
        cache_dir: str | Path | None = None,
        local_files_only: bool = False,
    ) -> Self:
        """Download only the catalog and pin later reads to its full Hub
        commit SHA."""
        from huggingface_hub import hf_hub_download

        index = Path(
            hf_hub_download(repo_id,
                            "index.jsonl",
                            repo_type="dataset",
                            revision=revision,
                            cache_dir=cache_dir,
                            local_files_only=local_files_only))
        # The Hub returns <cache>/<repo>/snapshots/<commit>/index.jsonl even
        # for a tag.
        # Resolving this symlink would yield a content blob and lose the
        # revision.
        commit = index.parent.name
        if not re.fullmatch(r"[0-9a-f]{40}",
                            commit) or index.parent.parent.name != "snapshots":
            raise ValueError(f"Missing Hub snapshot revision for {index}")
        dataset = cls(index.parent,
                      cache_dir=cache_dir,
                      local_files_only=local_files_only)
        dataset.repo_id = repo_id
        dataset.revision = commit
        return dataset

    def __len__(self) -> int:
        return len(self._tasks)

    def get_task(self, task_id: str) -> Task:
        """Look up a catalog entry by ID. An unknown ID raises KeyError."""
        return self[task_id]

    def get_tasks(self, task_ids: Iterable[str] | None = None) -> list[Task]:
        """List all catalog entries, or select IDs in the supplied order."""
        if task_ids is None:
            return list(self)
        if isinstance(task_ids, str):
            return [self.get_task(task_ids)]
        return [self.get_task(task_id) for task_id in task_ids]

    def __iter__(self) -> Iterator[Task]:
        return iter(self._tasks)

    @overload
    def __getitem__(self, key: int | str) -> Task:
        ...

    @overload
    def __getitem__(self, key: slice) -> list[Task]:
        ...

    def __getitem__(self, key: int | str | slice) -> Task | list[Task]:
        return self._by_id[key] if isinstance(key, str) else self._tasks[key]


class Toolathlon(Dataset):
    """The VFS-Bench Toolathlon suite."""

    suite = "toolathlon"


class UltraTerminals(Dataset):
    suite = "ultraterminals"


class AutomationBench(Dataset):
    suite = "automationbench"


class LiveClawBench(Dataset):
    suite = "liveclawbench"


class DataSpace(Dataset):
    suite = "dataspace"


class EnterpriseOps(Dataset):
    suite = "enterpriseops"


class ERPBench(Dataset):
    suite = "erpbench"


class ClawEval(Dataset):
    suite = "claweval"


class ComplexMCP(Dataset):
    """The seeded ComplexMCP software-use benchmark."""

    suite = "complexmcp"


class MCPAtlas(Dataset):
    """The VFS-Bench MCP-Atlas suite."""

    suite = "mcpatlas"


def load_dataset(release: str | Path | Dataset,
                 *,
                 revision: str | None = None,
                 local_files_only: bool = False) -> Dataset:
    """Open a checkout suite name, a release directory, or a Hub dataset ID."""
    if isinstance(release, Dataset):
        if revision or (local_files_only and not release.local_files_only):
            raise ValueError(
                "Set revision and cache policy when opening the dataset")
        return release
    if Path(release).expanduser().is_dir() or isinstance(release, Path):
        if revision:
            raise ValueError("A revision applies only to a Hub dataset ID")
        return Dataset(release, local_files_only=local_files_only)
    named = {
        "automationbench": AutomationBench,
        "ultraterminals": UltraTerminals,
        "dataspace": DataSpace,
        "liveclawbench": LiveClawBench,
        "erpbench": ERPBench,
        "enterpriseops": EnterpriseOps,
        "toolathlon": Toolathlon,
        "mcpatlas": MCPAtlas,
        "claweval": ClawEval,
        "complexmcp": ComplexMCP
    }
    if release in named:
        if revision:
            raise ValueError("Supply a Hub dataset ID to select a revision")
        return named[release](local_files_only=local_files_only)
    return Dataset.from_hub(release,
                            revision=revision or "main",
                            local_files_only=local_files_only)
