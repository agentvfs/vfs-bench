"""Every WideSearch trial reaches Tavily through tavily_guard, which keeps
the benchmark's published answers out of what tvly returns.

The Harbor environment calls `plan` on the trial's plan before it creates
the workspace, and `stop` as the trial stops (vfsbench_harbor's
`dataset_hook`). A task whose workspace has no `tvly` (another search
provider) is left as it is.
"""
import importlib.util
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
GOLD = HERE.parents[1] / "state/widesearch/data/widesearch_gold"

# By its path: this directory is no package, and holds a harbor/ of its own.
_spec = importlib.util.spec_from_file_location(
    "vfsbench_datasets.widesearch.tavily_guard", HERE / "tavily_guard.py")
tavily_guard = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(tavily_guard)


def gold_header(task_id: str) -> str:
    """The header line of the task's public upstream gold CSV, which a copy
    of its answers starts with."""
    csv = GOLD / f"ws_en_{task_id.rsplit('_', 1)[-1]}.csv"
    if not csv.is_file():
        raise RuntimeError(
            f"{csv} not found: run datasets/widesearch/download.py; the "
            "Tavily guard and the leak check need the published gold's header")
    return tavily_guard.gold_header(csv)


def plan(env, plan: dict) -> dict:
    """The plan with `tvly` pointed at a guard of the trial's own, which
    takes api.tavily.com's place in what the workspace may reach."""
    tvly = (plan["config"].get("clis") or {}).get("tvly")
    if tvly is None:
        return plan
    # The guard listens on this host's 127.0.0.1, and only a trial's own
    # daemon is given the plan's `allow`: anything else would run unguarded.
    if env._daemon_url is not None or env._workers is not None:
        raise RuntimeError(
            "WideSearch runs tvly through a Tavily guard that only a trial's "
            "own daemon may reach: run it without --ek daemon_url or workers")
    header = gold_header(env.task_id)
    guard = env._tavily_guard = tavily_guard.Guard(
        [header], env.trial_paths.trial_dir / "tavily-guard.jsonl")
    tvly["config"] = {
        **(tvly.get("config") or {}), "base_url": f"{guard.url}/rest"
    }
    plan["allow"] = [
        u for u in plan["allow"] if urlsplit(u).hostname != "api.tavily.com"
    ] + [guard.url]
    return plan


def stop(env) -> None:
    guard = vars(env).pop("_tavily_guard", None)
    if guard is not None:
        guard.close()
