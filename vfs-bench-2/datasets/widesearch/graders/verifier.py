"""Check a WideSearch trial for leaked answers before its grade.

Whatever the search provider, a run whose tools returned WideSearch's
published answers is not graded: `freeze` raises GradeFailed, so the trial
errors and is left out of the job's scores, with a `leak.json` artifact
saying what matched and where. It reads, from the trial:

- the agent's ATIF trajectory (``agent/trajectory.json``): what each tool
  call returned;
- the workspace's shell history (``agent_history``): what each command
  printed;
- the Tavily guard's log (``tavily-guard.jsonl``), when the guard ran.

Only what tools returned is scanned, never what the agent sent: the
oracle's command holds the gold table, and an agent may type the asked
columns or a gold URL itself. A match counts unless the agent's own words
so far (its tool inputs and messages) contain it, which covers the echoes
of its own query, a URL the guard refused and a file it wrote. Reading
``/workspace/output.md`` back is skipped. The matching is the guard's
(`Filter.matches`): the ``widesearch_gold`` and
``bytedance-seed/widesearch`` markers, URLs containing ``widesearch`` and
the task's public gold header (of three columns or more).

``tvly`` commands that succeeded while the guard logged no request mean
the guard was bypassed, which fails the grade too. A run with no
trajectory (nop, oracle, an agent that writes no ATIF) is ``unaudited``:
its history, if any, is still checked, and it is graded.
"""
import importlib.util
import json
import re
from pathlib import Path

from vfsbench_harbor.mirage_verifier import GradeFailed

HERE = Path(__file__).resolve().parent
OUTPUT = "/workspace/output.md"
FAILS = ("leaked", "guard bypassed")
TVLY = re.compile(r"(?<![\w./-])tvly\s+(search|extract|crawl|map|research)\b")
READ_OUTPUT = re.compile(
    r"\s*(cat|head|tail|nl|less|more)\b[^|;&<>`$()]*?\boutput\.md\s*")

# By its path, as the Harbor environment loads it: the gold header's source.
_spec = importlib.util.spec_from_file_location(
    "vfsbench_datasets.widesearch.environment_hook",
    HERE.parent / "environment.py")
hook = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(hook)


def _text(content) -> str:
    """An ATIF message or result as text: a string, or its text parts."""
    if content is None:
        return ""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "\n".join(
            str(p.get("text", "")) for p in content
            if isinstance(p, dict) and p.get("type") == "text")
    return json.dumps(content)


def _leaves(value) -> list[str]:
    """Every string in a tool call's arguments."""
    if isinstance(value, dict):
        return [s for v in value.values() for s in _leaves(v)]
    if isinstance(value, list):
        return [s for v in value for s in _leaves(v)]
    return [value] if isinstance(value, str) else []


def _reads_output(arguments) -> bool:
    """Whether a call only reads output.md back: a shell command, or a file
    tool whose one string argument is its path."""
    if isinstance(arguments, str):
        return bool(READ_OUTPUT.fullmatch(arguments))
    if isinstance(arguments, dict) and isinstance(arguments.get("command"),
                                                  str):
        return _reads_output(arguments["command"])
    strings = _leaves(arguments)
    return len(strings) == 1 and strings[0].endswith(OUTPUT)


def _calls(trajectory: dict):
    """(call id, the agent's words since the last item, the call's
    arguments, what it returned) for each tool result of the trajectory's
    agent steps, in order; an item of the agent's words alone (no result)
    ahead of each step's results."""
    for step in trajectory.get("steps") or []:
        if not isinstance(step, dict) or step.get("source") != "agent":
            continue
        said = [_text(step.get(k)) for k in ("message", "reasoning_content")]
        sent = {}
        for call in step.get("tool_calls") or []:
            sent[call.get("tool_call_id")] = call.get("arguments")
            said += _leaves(call.get("arguments"))
        yield None, said, None, ""
        for result in (step.get("observation") or {}).get("results") or []:
            arguments = sent.get(result.get("source_call_id"))
            yield (result.get("source_call_id"), [], arguments,
                   _text(result.get("content")))


def _commands(history: list) -> list[tuple]:
    """Each command of the shell history and its result ({} if none)."""
    results = {
        e.get("parent"): e
        for e in history if e.get("type") == "result"
    }
    return [(str(e.get("command") or ""), results.get(e.get("id")) or {})
            for e in history if e.get("type") == "command"]


def _runs(commands: list):
    """The same as `_calls` for each command of the shell history."""
    for i, (command, result) in enumerate(commands):
        yield i, [command], command, "\n".join(
            str(result.get(k) or "") for k in ("stdout", "stderr"))


def _scan(f, source: str, calls) -> list[dict]:
    found = []
    own = ""
    for call, said, arguments, text in calls:
        own += "\n" + hook.tavily_guard._flat("\n".join(said))
        if not text or _reads_output(arguments):
            continue
        flat = hook.tavily_guard._flat(text)
        for match in f.matches(text):
            if match in own:
                continue
            at = flat.find(match)
            found.append({
                "source": source,
                "call": call,
                "match": match[:200],
                "excerpt": flat[max(0, at - 60):at + 140][:200],
            })
    return found


def audit(f, trajectory, history: list, guard: list, guarded: bool) -> dict:
    """The leak check's record (leak.json) for a trial: `trajectory` its
    ATIF or None, `history` its agent_history(), `guard` the guard log's
    lines, `guarded` whether tvly ran through the guard."""
    matches = (_scan(f, "trajectory", _calls(trajectory))
               if trajectory is not None else [])
    commands = _commands(history)
    matches += _scan(f, "history", _runs(commands))
    tvly = [
        i for i, (command, result) in enumerate(commands)
        if TVLY.search(command) and result.get("exit_code") == 0
    ]
    guard = [line for line in guard if line.strip()]
    if matches:
        verdict = "leaked"
    elif guarded and tvly and not guard:
        verdict = "guard bypassed"
    elif trajectory is None:
        verdict = "unaudited"
    else:
        verdict = "clean"
    return {
        "leak_check": verdict,
        "sources": {
            "trajectory": trajectory is not None,
            "history": len(commands),
            "guard_log": len(guard),
        },
        "matches": matches[:20],
        "tvly": tvly if verdict == "guard bypassed" else [],
    }


async def freeze(verifier, definition, stage, budget):
    if definition["inputs"][:1] != [OUTPUT]:
        raise ValueError(f"index.ts grades inputs[0], which must be {OUTPUT}")
    trajectory = verifier.trial_paths.agent_dir / "trajectory.json"
    log = verifier.trial_paths.trial_dir / "tavily-guard.jsonl"
    record = audit(
        hook.tavily_guard.Filter([hook.gold_header(verifier.task_id)]),
        json.loads(trajectory.read_text()) if trajectory.is_file() else None,
        await verifier.environment.agent_history(),
        log.read_text().splitlines() if log.is_file() else [],
        getattr(verifier.environment, "_tavily_guard", None) is not None)
    if record["leak_check"] in FAILS:
        raise GradeFailed(
            f"WideSearch leak check: {record['leak_check']} "
            "(verifier/leak.json)", {"leak.json": record})
    verifier._artifacts({"leak.json": record})
    return await verifier._background(verifier._freeze_files,
                                      definition,
                                      stage,
                                      budget=budget)
