# WideSearch-Verified

Formerly WideSearch Pro, whose `ws_pro_<nnn>` is `ws_verified_<nnn>` here.

89 English tasks from
[ByteDance-Seed/WideSearch](https://github.com/ByteDance-Seed/WideSearch) @
`9825ba7` (MIT), with its data from
[Hugging Face](https://huggingface.co/datasets/ByteDance-Seed/WideSearch) @
`6531a7e` (CC0-1.0), each corrected by an audit of upstream's 100 English
tasks against their sources. Each task asks for one Markdown table of many
entities (universities, films, companies, ...) gathered from the web.
Upstream's own evaluator grades the table against a gold table: no page is
fetched, but an LLM judge aligns key columns and scores the columns its task
marks `llm_judge`. The reward is item F1; upstream's all-or-nothing `score`
comes with it as `success`, with row and item precision, recall and F1.

The workspace reaches the internet through `tvly`, Mirage's Tavily CLI,
alone, by way of a guard that keeps the published answers out of what it
returns ([Leak protection](#leak-protection)). The gold answers are fixed: the web can drift
from them (the gold dates from 2025, and the audit pins many tasks to a
date or a named source), but the grade of a given table does not depend on
the day, beyond the judge's variation.

## Fetch and run

From `vfs-bench-2/`. `download.py` needs `git`, `uv` and the network; it
then runs `convert.py`, which writes the gold the tasks are graded on.

```sh
uv run --project datasets/widesearch python -I datasets/widesearch/download.py
uv run --project datasets/widesearch python -I datasets/widesearch/convert.py --check
TAVILY_API_KEY=dummy uv run --project formats/harbor harbor run -y \
  -p datasets/widesearch/ws_verified_022/harbor -a nop \
  --env vfsbench_harbor:MirageEnvironment --verifier vfsbench_harbor:MirageVerifier
```

`harbor/job.yaml` lists all 89 tasks. `-a nop` grades an empty
`/workspace` and scores 0 without calling a judge. `-a oracle` writes the
gold table and needs the judge's key. Neither writes a trajectory, so
their `verifier/leak.json` says `unaudited`. A real run makes paid calls on every
side:

| Key | Who uses it |
|---|---|
| `TAVILY_API_KEY` | the agent's `tvly`; the environment fills it into the workspace as it creates it and writes it to no file |
| `JUDGE_API_KEY` | upstream's judge |
| `JUDGE_API_BASE` | optional: an OpenAI-compatible endpoint, `https://api.openai.com/v1` by default |
| `JUDGE_MODEL` | optional: the judge model, `gpt-4.1` by default |
| `JUDGE_MODEL_PREFIX` | optional: put before `JUDGE_MODEL`, for a router whose model names take one (`openai/`) |
| the agent's own | Claude Code or Codex |

The judge reads only these `JUDGE_*` names, never the agent's `OPENAI_*`
settings. Upstream sends a model whose name contains `doubao` or `k2`, or
starts with `ep`, to Volcengine's Ark client instead; pick a `JUDGE_MODEL`
that does not.

## What changes from upstream

| Upstream | Here |
|---|---|
| `widesearch.jsonl` and `widesearch_gold/` on Hugging Face | `ws_verified_<nnn>/harbor/`, and the gold in `graders/verified/data/` (upstream's layout), which `convert.py` writes from the pinned data and the audit's edits |
| `query`, answered in the agent's final message | the edited query, then a section on this workspace: a shell, the web through `tvly` alone, the table written to `/workspace/output.md` |
| Its agent's tools, `search_global` and `text_browser_view`, which call ByteDance's internal APIs (its README: implement your own) | `workspace/workspace.yaml`: Mirage's shell with no Python machine, `curl` and `wget` refused, `tvly` installed, `internet: [https://api.tavily.com]` |
| No agent time limit | 1 h (`AGENT_TIMEOUT` in `convert.py`); Harbor's adapter gives 30 min |
| `evaluate_single_query`, run by its batch script on the final message | `graders/index.ts` runs `graders/python/grade.py`, which calls the same function unchanged from `state/widesearch/upstream/` at the pinned commit, on the `output.md` the verifier froze, with the locked environment `download.py` installed (`state/widesearch/venv/`) |
| Its task loader | `grade.py` builds the task as upstream's Hugging Face loader does, from `graders/verified/data/`, after `index.ts` checks the task's gold and `widesearch.jsonl` line against the sha256 that `graders/manifest.json` pins |
| The judge: `AzureOpenAI` with `gpt-4.1-2025-04-14`, keys left empty in `config.py` | `openai.OpenAI` at `JUDGE_API_BASE` with `JUDGE_MODEL_PREFIX` + `JUDGE_MODEL`, keys from the environment; set at import by `grade.py`, so the checkout stays clean |
| A judge call that fails or a reply that does not parse scores the column 0 | fails the grade (`GradeError`), which says nothing of the answer |
| A table whose keys match no gold row: the judge is asked about an empty column, and pandas' probe of the other metrics with a row of NaN raises | 0, with no judge call (`judge_column` and `metric_call` in `grade.py`) |
| Any exception in `evaluate_single_query` scores 0 ("evaluator error") | still 0 when replaying its steps on the agent's table alone (parse, column map, cast to text, duplicate keys dropped) raises, recorded as `answer_error` in `result.json`; otherwise the grade fails (`GradeError`) |
| Number, date and table traps in `exact_match`, `number_near`, `date_near`, `extract_number`, `norm_date`, the response parser and the merge | fixed for these tasks (`verified_metrics` and `verified_text` in `grade.py`): thousands commas, a whole number's `.0`, `%` on one side only, an en dash or minus sign read as positive, an ordinal `No.` before a rank, an escaped pipe in a cell, two answer rows matching one gold key, an accent in a name, a missing or year-only date read as one of the current year or month, and a key that is a gold key mapped to another one. `name_set` lets `exact_match` compare a list of names the question fixes, in any order (`ws_verified_036`) |
| A headline success rate (`score`) and item F1 | the reward is item F1, as Harbor's adapter reports; `success` is upstream's `score` |

## The audit's edits

An audit checked upstream's 100 English tasks against their sources.
`graders/verified.json` names the 11 removed and why: 8 by the audit (an
undefined answer set, a source behind a login, gold that covers a fraction
of the answer set, ...), 2 while authoring gold whose sources could not be
recovered, and `ws_en_013` after benchmarking, because Claude's output
filter blocked 5 of its 13 benchmark runs at random; that task is not
otherwise defective. `ws_en_002`, first removed for an undefined answer set, is
back: each brand's own site of June 2025 now defines its products. So is
`ws_en_057`, whose award lists had no rule for what counts: the Annie Awards'
own yearly pages now define them, and Box Office Mojo gives the winners'
box office. So is `ws_en_084`, whose gold covered a fraction of the answer
set: one Wikipedia list, as saved on 24 June 2025, now defines its incidents.
So is `ws_en_067`, whose student numbers had no recoverable source: Korean
Wikipedia as it stood on January 15, 2026 now gives them. So is `ws_en_079`,
whose figures were not published for every resort: it now asks for every
Macau casino resort and year, 2015 to 2025, whose own annual report prints
them. So is `ws_en_036`, whose gold had 12 of 117 jobs: it now asks which U.S.
Attorney's Offices did not ask the same of applicants in all their attorney
jobs of 2025, and USAJOBS' data on past jobs and its 343 announcements give
the answer.

Each kept task becomes `ws_verified_<nnn>`: `verified.py` applies
`graders/verified/edits/<ws_en_id>.json` (date pins and named sources in the
instruction, dropped columns, grading changes, corrected, deleted and added
gold rows, and 15 tables of authored gold that cite named public sources)
and fails on any edit that does not match the upstream text exactly once.
`python -I verified.py` checks every edit without writing. 13 tasks keep a
slice that a closed-book probe could largely recall; their edit files say so
(`memorization_flag`).

## The gold

The edit files are committed. What is made from them and upstream's public
gold, `graders/verified/data/` and each task's `harbor/solution/solve.sh`, is
not (`.gitignore`): `download.py` runs `convert.py`, which writes them, and
`graders/manifest.json` pins each task's gold table and `widesearch.jsonl`
line by sha256. `graders/index.ts` refuses to grade a task whose gold is
missing or differs from its pin, as a failed grade, not a reward of 0.

`solve.sh` writes the gold table's required columns with `cat` and a
here-document; Harbor hands it to the oracle agent alone. A Markdown row
cannot hold a line break or a `|`, and upstream's parser has no escape for
either, so 170 gold cells with a line break and 12 with a `|` are written
with spaces in their place. The gold still scores 1.0 on all 89 tasks
(`tests/test_grade.py`, with a stand-in judge).

## The gold answers are public

Upstream's gold tables are on Hugging Face (ungated) and in Harbor's
`laude-institute/harbor-datasets`, and this dataset's edits are in this
repository. `tvly extract` reads any URL and `tvly search` surfaces those
pages for ordinary queries. `--exclude-domains` is the agent's flag, and
neither `tvly`'s config nor the workspace profile can impose one, so two
things keep the answers out of a run.

## Leak protection

**The Tavily guard** (`tavily_guard.py`, started by `environment.py`, the
dataset's Harbor hook). Every trial reaches Tavily through a guard of its
own, listening on the host's `127.0.0.1`: `tvly`'s `base_url` points at
it, and it takes `https://api.tavily.com`'s place in what the workspace may
reach, so the workspace has no direct route to Tavily.

- A result whose URL contains `widesearch` (any case), or whose text names
  the gold files (`widesearch_gold`, `ByteDance-Seed/WideSearch`) or
  contains the task's public gold header (the CSV's first line, when it has
  3 columns or more), is dropped.
- `extract`, `crawl` and `map` of such a URL fail as an unfetchable page
  would (`Failed to fetch url`).
- A reply that lost a result has its search `answer` or research report
  emptied, since Tavily wrote it from that result too. What the caller
  sent, echoed back (a query that names the asked columns), is kept.
- `tvly research --stream` is refused: a stream cannot be filtered whole.
- Other Hugging Face pages pass, such as the model cards ws_verified_090's gold
  comes from.
- Each request is a line of `<trial>/tavily-guard.jsonl` (endpoint, status,
  what was dropped, credits). A failure inside the guard is a 502 and a
  log line.
- A trial fails before the agent starts if `state/widesearch/` is missing
  (run `download.py`), or with `--ek daemon_url` or `--ek workers`: those
  daemons are never given the guard's address.
- With another provider (no `tvly` in the task's `clis`) the guard is off;
  the leak check still applies.

**The leak check** (`graders/verifier.py`), before every grade, for any
provider. It reads what tools returned in the agent's ATIF trajectory
(`<trial>/agent/trajectory.json`) and what commands printed in the
workspace's shell history, never the commands or tool inputs themselves
(the oracle's command holds the gold table). It looks for the guard's
matches: the markers, a URL containing `widesearch` and the gold header. A
match counts unless the same call's input holds it, so the echo of a query
or of a gold URL the guard refused is no leak. The gold header also counts
only if no earlier tool input held it: 38 instructions list it as their
columns, and an agent may write a CSV draft with them and read it back.
Reading `/workspace/output.md` back is skipped. The
verdict is `verifier/leak.json`:

| `leak_check` | When | Grade |
|---|---|---|
| `leaked` | a tool returned a match | fails (`GradeFailed`): the trial errors and is left out of the scores; `leak.json` names each match, its call id or command index, and an excerpt |
| `guard bypassed` | a `tvly search/extract/crawl/map/research` command succeeded while the guard logged no request | fails, as above |
| `unaudited` | no trajectory (`nop`, `oracle`, an agent that writes no ATIF); its shell history, if any, is still checked | graded |
| `clean` | none of the above | graded |

Harbor may retry an errored trial, which costs another agent run.

## Swapping the search provider

The provider is set in `convert.py`'s templates; edit them and regenerate
(`convert.py`, then `convert.py --check`):

- `WORKSPACE_YAML`: `internet` (the provider's https hosts), `secrets` (its
  key's name), `clis` (Mirage's CLI for it and its config), and the deny
  `reason`s for `curl` and `wget`;
- `OVERLAY`: the instruction's paragraph on this workspace, which names the
  command and its subcommands;
- the run commands in `job_yaml()` and this README, which name
  `TAVILY_API_KEY`.

A host must be https: the environment refuses an http one, and a `${NAME}`
not listed in `secrets`, when it plans the task. Without `tvly` the Tavily
guard is off, while the leak check still runs on the trajectory and the
shell history.

## Known limitations

- A tool call that prints nothing for 60 s is cut by the agent client, for
  a cause not yet known; a long silent `tvly research` call is affected.
- The judge model is undated: `gpt-4.1`, where upstream pins
  `gpt-4.1-2025-04-14`. Set `JUDGE_MODEL` to pin one.
- The agent's clock is not pinned.
- Mirage's `/SKILL.md` gives `tvly`'s full help, not only its command
  names.
- The guard hides every result whose URL contains `widesearch`, whatever
  the site, and pages quoting a task's columns as a comma-separated row.
- The leak check matches the gold header as one row of its exact columns:
  a copy reformatted (a Markdown table, quoted cells) or a copy of rows
  without the header is not caught, nor a header that an earlier tool
  input of the agent's held (a query naming the columns, say). Without a
  trajectory it sees shell commands only, not other tools.
- An exception the agent's table causes after upstream drops its duplicate
  keys (in a preprocess function or the merge, say) is not traced to the
  answer, so it fails the grade rather than scoring 0.
- Gold tables run from 4 to 533 rows (median 25): the largest are many
  `tvly` calls in an hour, and upstream's judge scores each judged column
  in one prompt of at most 10,240 output tokens.

## Checks

`tests/test_grade.py` (unittest; most cases skip without `state/widesearch/`
and the gold), `tests/grader.test.ts` (in `pnpm test`), and the guard's and
the leak check's (`tests/fixtures/` holds small ATIF trajectories; a fake
Tavily on `127.0.0.1` stands in for api.tavily.com):

```sh
uv run --project datasets/widesearch python -I datasets/widesearch/tests/test_grade.py
node --test datasets/widesearch/tests/grader.test.ts
uv run --project formats/harbor python -I datasets/widesearch/tests/test_tavily_guard.py
uv run --project formats/harbor python -I datasets/widesearch/tests/test_leak_check.py
uv run --project formats/harbor python -I formats/harbor/test_mirage_verifier.py
```

- **Untouched seed:** no `output.md`, or text with no table, scores 0
  without a judge call.
- **Known-good outcome:** the gold scores 1.0 on all 89 tasks, and twice
  alike; `solve.sh` writes exactly that gold.
- **Valid alternative:** reordered columns and rows, a fenced table, and
  plain ranks for the gold's `No.1` earn full credit.
- **Plausible mistake:** a wrong count, a corrected singer, a tightened
  tolerance, a pinned intake, a named source and upstream's table for a
  swapped slice each lose credit and `success`.
- **Second audit:** `SecondAudit` checks a sample of its corrected cells and
  tolerances, and that thirteen of its judging rules reach the judge with
  their own column.
- **Unwanted side effects:** an extra row, a deleted gold row and a key
  repeated under another spelling cost precision.
- **Infrastructure failures:** an unparsed judge reply exits 3; gold that
  is missing or differs from its pin fails the grade (`grader.test.ts`).
  A table upstream cannot parse, or whose keys match no gold row on any
  of the 89 tasks, scores 0, while an exception on the grader's or the
  gold's side exits 3.
- **Comparable scores:** `VerifiedFixes` grades the same answers on the same
  gold under upstream's rules, Verified's, and Verified's less one fix; each
  fix accounts for its case's difference.
- The judge reads `JUDGE_*` alone, not the agent's `OPENAI_*`
  (`JudgeSettings`, and `test_widesearch_uses_only_explicit_judge_settings`
  in `formats/harbor/test_mirage_verifier.py`).
- **Leaks:** ws_verified_015's research report citing `widesearch_gold`, a gold
  URL in a command's output, and the gold header on a page the agent never
  wrote each fail the grade with `leak.json`; ws_verified_090's model cards,
  the oracle's heredoc, the agent's own CSV draft, a refused gold URL echoed
  back and `cat /workspace/output.md` do not. A run with no trajectory is
  `unaudited` and graded; `tvly` calls the guard never logged fail it,
  unless the task has no `tvly`; `tvly --help` needs no guard. The guard
  drops gold results, empties the answer they fed, fails extracts of gold
  URLs, keeps the model cards and a query's echo, and logs each request.
- `output.md` is every task's first grader input, as `index.ts` reads it.
- `convert.py --check` passes, and catches a changed or stray file.

No real judge was called for these checks, so they do not measure the
judge's own variation.
