"""Grade one WideSearch-Verified answer with upstream's own evaluator.

    python grade.py <instance_id> <output.md> <data dir> <logs dir>

graders/index.ts runs it with the venv download.py made, from upstream's
checkout (``src`` importable), on ``graders/verified/data`` (upstream's data
layout, which convert.py writes). It loads the task as upstream's Hugging
Face loader does (``evaluation`` decoded, the gold table's columns
normalised and cut to ``required``), wraps ``output.md``'s text as the
agent's response, and calls ``evaluate_single_query`` unchanged.
``reward.json`` gets ``reward`` (item F1), ``success`` (upstream's 0/1
``score``) and the row and item precision, recall and F1.

Some things change, at import or around the call, so the checkout stays
clean:

- the judge's client: upstream builds ``AzureOpenAI`` for every ``gpt``
  model; an ``OpenAI`` client at ``JUDGE_API_BASE``
  (``https://api.openai.com/v1`` by default) takes its place;
- the judge's model and key: ``default_eval_config`` gets
  ``JUDGE_MODEL_PREFIX`` + ``JUDGE_MODEL`` (``gpt-4.1``, where upstream
  names ``gpt-4.1-2025-04-14``) and ``JUDGE_API_KEY``. The agent's
  ``OPENAI_*`` settings are never read;
- a judge reply that is missing or not upstream's JSON, which upstream
  scores 0, fails the grade instead (exit 3): it says nothing of the answer;
- a table whose keys match no gold row scores 0 without a judge call:
  upstream asks the judge about an empty column, and pandas probes its
  other metrics with a row of NaN, which they raise on;
- upstream turns any exception in ``evaluate_single_query`` into a 0
  ("evaluator error"). Its steps on the agent's table (parsing it, renaming
  its columns by the judge's map, coercing them to text and dropping its
  duplicate keys) are replayed on the table alone (``answer_error``); an
  error they raise is the answer's, and still scores 0. Any other one is
  the grader's and fails the grade (exit 3);
- a ``ws_verified_`` task is graded with upstream's number formatting and
  table traps fixed (``verified_metrics`` and ``verified_text``): thousands
  commas, a whole number's ``.0``, ``%`` on one side only, an en dash or
  minus sign read as positive, an ordinal ``No.`` before a rank, an escaped
  pipe in a cell, two answer rows matching one gold key, an accent in a
  name, a missing or year-only date read as one of the current year or
  month, and a key that is a gold key mapped to another one;
- ``name_set`` is a preprocess of ours: it lets ``exact_match`` compare a
  list of names the question fixes, in any order, where a judge can miss
  that two such lists are equal.
"""
import contextlib
import dataclasses
import itertools
import json
import math
import os
import re
import sys
import traceback
import unicodedata
from pathlib import Path

import openai
import pandas as pd
from src.evaluation import evaluation, metric_utils
from src.evaluation.data_loader import WideSearchQuery, WideSearchResponse
from src.evaluation.evaluation import evaluate_single_query
from src.utils import llm
from src.utils.config import model_config
from src.utils.utils import norm_column

# A judge call failed, or upstream's evaluator raised for the grader's sake.
FAILED = 3
METRICS = ("precision_by_item", "recall_by_item", "f1_by_item",
           "precision_by_row", "recall_by_row", "f1_by_row")
OPENAI = "https://api.openai.com/v1"
failures: list[str] = []


def client(*, azure_endpoint, api_key, timeout, **_):
    """An OpenAI client where upstream builds an Azure one."""
    return openai.OpenAI(base_url=azure_endpoint or OPENAI,
                         api_key=api_key,
                         timeout=timeout)


def completion(*args, **kwargs):
    """Upstream's judge call, noting a reply with no content."""
    try:
        result = llm.llm_completion(*args, **kwargs)
    except Exception as e:
        failures.append(f"judge call failed: {e!r}")
        raise
    if result is None or result.content is None:
        failures.append("judge returned no content")
    return result


def parsed(content):
    """Upstream's reply parser, noting a reply that is not its JSON."""
    out = upstream_parse(content)
    if out is None:
        failures.append(f"judge reply not JSON: {str(content)[-300:]!r}")
    return out


upstream_parse = metric_utils.parse_markdown_json
llm.AzureOpenAI = client
metric_utils.llm_completion = completion
metric_utils.parse_markdown_json = parsed
model_config["default_eval_config"].update(
    model_name=os.environ.get("JUDGE_MODEL_PREFIX", "") +
    (os.environ.get("JUDGE_MODEL") or "gpt-4.1"),
    base_url=os.environ.get("JUDGE_API_BASE") or OPENAI,
    api_key=os.environ.get("JUDGE_API_KEY", ""))


def verified_rules(instance_id: str) -> bool:
    """Whether the task is a ``ws_verified_`` one, graded with the fixes."""
    return instance_id.startswith("ws_verified_")


def verified_text(text: str) -> str:
    """Upstream splits a row on every "|", so one escaped pipe in a cell
    zeroes the table; it becomes "/"."""
    return text.replace("\\|", "/")


MINUS = re.compile(r"(?<!\w)[\u2212\u2012\u2013\u2014](?=\s*\d)")


def canon(text: str) -> str:
    """A number as one spelling: an en dash or minus sign before digits is
    '-', thousands commas go, and a whole number loses its '.0'."""
    text = MINUS.sub("-", str(text))
    text = re.sub(r"(?<=\d),(?=\d{3}(?!\d))", "", text)
    return re.sub(r"^([-+]?\d+)\.0+$", r"\1", text.strip())


def fold(text: str) -> str:
    """text without its accents: "Colón" and "Colon" are one name."""
    return re.sub(r"[\u0300-\u036f]", "", unicodedata.normalize("NFKD", text))


def verified_exact_match(response, target):
    return exact_match(fold(canon(response)), fold(canon(target)))


def verified_number_near(response, target, criterion):
    """Upstream's, then with '%' dropped on both sides: '88%' and '88' agree
    in a column of percentages, where upstream reads one of them as 0.88."""
    score, msg = number_near(canon(response), canon(target), criterion)
    if score:
        return score, msg
    return number_near(
        canon(response).replace("%", ""),
        canon(target).replace("%", ""), criterion)


def verified_extract_number(content):
    """Upstream's, after dropping an ordinal "No." before digits: upstream
    reads the gold's rank "No.1" as ".1", which no answer's "1" matches."""
    text = re.sub(r"\bno\.\s*(?=\d)",
                  "",
                  MINUS.sub("-", str(content)),
                  flags=re.I)
    return extract_number(text)


def name_set(content):
    """A list of names, split at ";" or ",", as one spelling in any order."""
    names = (" ".join(n.lower().split())
             for n in re.split("[;,]", str(content)))
    return "; ".join(sorted({n for n in names if n}))


YEAR = re.compile(r"\W*(\d{4})\W*")


def verified_norm_date(content):
    """Upstream's, but a missing date stays missing and a bare year stays a
    year: dateparser reads "nan" as August 1 of the current year, and fills a
    year's month in from today's."""
    if str(content) == "nan":
        return "-"
    year = YEAR.fullmatch(str(content))
    return year[1] if year else norm_date(content)


def verified_date_near(response, target):
    """Upstream's, but where the gold is a bare year ("-, 1965") any date in
    it is right; a bare year is no answer to a full date."""
    if YEAR.fullmatch(target) or YEAR.fullmatch(response):
        same = YEAR.fullmatch(target) and response[:4] == target
        return float(
            bool(same)), f"year, response: {response}, target: {target}"
    return date_near(response, target)


exact_match = metric_utils.metric_function_registry["exact_match"]
date_near = metric_utils.metric_function_registry["date_near"]
norm_date = metric_utils.preprocess_function_registry["norm_date"]
number_near = metric_utils.metric_function_registry["number_near"]
extract_number = metric_utils.preprocess_function_registry["extract_number"]


def one_row_per_key(df, on):
    """df without rows whose key repeats; a row whose key was already that key
    before upstream's LLM key map wins, else the first."""
    own = sum(
        (df[f"{c}_before_map"].map(metric_utils.norm_str) ==
         df[c].map(metric_utils.norm_str) if f"{c}_before_map" in df else True)
        for c in on)
    return (df.assign(_own=own).sort_values(
        "_own", ascending=False, kind="stable").drop_duplicates(
            subset=on).drop(columns="_own").sort_index())


def own_keys(left, right, on):
    """right, each row's key put back to the answer's own spelling in the
    columns where that makes it a gold key.

    The judge maps each key column alone, so it can move a value the gold has
    to a similar one of another row: "National Front" in France to the
    "National Front (UK)" of ws_en_074."""
    gold = set(left[on].itertuples(index=False, name=None))

    def key(row):
        spellings = [(metric_utils.norm_str(row[f"{c}_before_map"]),
                      row[c]) if f"{c}_before_map" in right else (row[c], )
                     for c in on]
        return next((k for k in itertools.product(*spellings) if k in gold),
                    tuple(row[c] for c in on))

    right = right.copy()
    if len(right):
        right[on] = [key(row) for _, row in right.iterrows()]
    return right


def verified_merge(left, right, on, how, **kwargs):
    """Upstream's merge, on `own_keys` and with one row per key on each side
    of the inner join.

    Upstream drops duplicate keys before its LLM key map and norm_str, so two
    answer rows that they turn into one key (MA Broadcast Journalism and
    MA Journalism in ws_verified_009) both match one gold row, and item recall
    passes 1. The extra rows stay in the answer's row count, unmatched."""
    right = own_keys(left, right, on)
    if how == "inner":
        left, right = one_row_per_key(left, on), one_row_per_key(right, on)
    return merge(left, right, on=on, how=how, **kwargs)


merge = pd.merge


@contextlib.contextmanager
def verified_metrics():
    """Upstream's registries and merge with Verified's fixes, for one grade."""
    metrics = metric_utils.metric_function_registry
    preprocess = metric_utils.preprocess_function_registry
    saved = dict(metrics), dict(preprocess)
    metrics.update(exact_match=verified_exact_match,
                   number_near=verified_number_near,
                   date_near=verified_date_near)
    preprocess.update(extract_number=verified_extract_number,
                      norm_date=verified_norm_date,
                      name_set=name_set)
    pd.merge = verified_merge
    try:
        yield
    finally:
        pd.merge = merge
        metrics.clear(), metrics.update(saved[0])
        preprocess.clear(), preprocess.update(saved[1])


def query(instance_id: str, data: Path) -> WideSearchQuery:
    """The task, as upstream's WideSearchDataLoaderHF builds it."""
    with (data / "widesearch.jsonl").open(encoding="utf-8") as f:
        rows = [json.loads(line) for line in f if line.strip()]
    item = next(r for r in rows if r["instance_id"] == instance_id)
    item["evaluation"] = json.loads(item["evaluation"])
    answer = pd.read_csv(data / "widesearch_gold" / f"{instance_id}.csv")
    answer.columns = [norm_column(c.strip()) for c in answer.columns]
    item["answer"] = answer[item["evaluation"]["required"]]
    return WideSearchQuery(**item)


def metric_call(response, target, criterion, name):
    """Upstream's, but 0 for the row of NaN pandas' apply probes it with when
    the join is empty; a real cell is text by then (or a date)."""
    if all(isinstance(v, float) and math.isnan(v) for v in (response, target)):
        return 0.0, "no row matched"
    return upstream_metric_call(response, target, criterion, name)


def judge_column(response, target, criterion, config_name):
    """Upstream's llm_judge_column, with no judge call for no cells."""
    if not response:
        return [], []
    return llm_judge_column(response, target, criterion, config_name)


upstream_metric_call = evaluation.metric_call
llm_judge_column = evaluation.llm_judge_column
evaluation.metric_call = metric_call
evaluation.llm_judge_column = judge_column


def key_map(response, reference, config_name):
    """Upstream's primary_key_preprocess, its map kept for answer_error."""
    out = primary_key_preprocess(response, reference, config_name)
    key_maps[json.dumps([response, reference], default=str)] = out
    return out


primary_key_preprocess = evaluation.primary_key_preprocess
evaluation.primary_key_preprocess = key_map
key_maps: dict[str, dict] = {}


def answer_error(query: WideSearchQuery, text: str) -> str | None:
    """The error upstream's reading of the agent's table raises, or None.

    evaluate_single_query's steps on the response, up to its
    drop_duplicates, in its order, with the column map its judge gave: the
    table parsed, its columns normalised and renamed, each cast to text (to
    float first where the gold's is float), and its duplicate keys dropped.
    The gold's side is not replayed: an error there is not the answer's."""
    required = query.evaluation["required"]
    answer_df = query.answer
    answer_df.columns = [norm_column(c) for c in answer_df.columns]
    try:
        df = WideSearchResponse(instance_id=query.instance_id,
                                response=text).extract_dataframe()
        if df is None:
            return None
        df.columns = [norm_column(c) for c in df.columns]
        if set(required) != set(df.columns):
            df.rename(columns=key_maps.get(
                json.dumps([df.columns.tolist(), required], default=str), {}),
                      inplace=True)
        if set(required) != set(df.columns):
            return None  # upstream scores it 0 without raising
        for col in required:
            try:
                answer_type = answer_df[col].dtype
                response_type = df[col].dtype
            except Exception:
                answer_type = response_type = None
            if response_type == int and answer_type == float:
                df[col] = df[col].astype(float)
            df[col] = df[col].astype(str)
        df.drop_duplicates(subset=query.evaluation["unique_columns"],
                           inplace=True)
    except Exception:
        return traceback.format_exc()
    return None


def main(instance_id: str, output: str, data: str, logs: str) -> int:
    verified = verified_rules(instance_id)
    logs_dir = Path(logs)
    logs_dir.mkdir(parents=True, exist_ok=True)
    path = Path(output)
    text = path.read_text(encoding="utf-8") if path.is_file() else None
    if text and verified:
        text = verified_text(text)
    response = (WideSearchResponse(instance_id=instance_id, response=text)
                if text is not None else None)
    fault = None
    with verified_metrics() if verified else contextlib.nullcontext():
        details = dataclasses.asdict(
            evaluate_single_query(query(instance_id, Path(data)), response,
                                  str(logs_dir / "cells.csv")))
        if details["msg"].startswith("evaluator error") and not failures:
            fault = answer_error(query(instance_id, Path(data)), text)
            if fault is None:
                failures.append(details["msg"])
    (logs_dir / "result.json").write_text(
        json.dumps(
            {
                **details, "judge_failures": failures,
                "answer_error": fault
            },
            ensure_ascii=False,
            indent=1))
    if failures:
        print("\n".join(failures), file=sys.stderr)
        return FAILED
    rewards = {
        "reward": details["f1_by_item"],
        "success": details["score"],
        **{
            k: details[k]
            for k in METRICS
        },
    }
    (logs_dir / "reward.json").write_text(json.dumps(rewards, indent=1))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(*sys.argv[1:]))
