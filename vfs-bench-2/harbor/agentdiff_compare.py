"""The Agent-Diff fakes against upstream's backend: the same requests to
both, every reply and every run's diff compared.

    python3 -I agentdiff/setup.py          # upstream, and its backend's image
    uv run --project agentdiff python -I harbor/agentdiff_compare.py \
        [scenario ...] [-v]

Upstream's backend runs as the pre-Harbor port ran it, under Docker
(``agentdiff/backend.ts``), for the comparison only; the fake runs as a
Harbor job starts it (``harbor/fakes.ts``), seeded with a committed task's
fixture. Each scenario (``agentdiff_calls/<service>.py``) is a list of
requests, run on a fresh environment of upstream's (``initEnv`` from the
template, impersonating its user, then ``startRun``) and a fresh run of
the fake; a request may name what an earlier reply of its own side held
(``${2.id}``: the third reply's ``id``). For each request the status, the
content type, a redirect's target and the body are compared; at the end the
run's diff, upstream's ``diffRun`` against the fake's as the verifier
computes it (``agentdiff_grade.py``), and every task's evaluation of it,
upstream's ``evaluateRun`` against the grader's.

What both sides draw at random or stamp from their clocks is not compared
as is: a new row's id is compared by the order it first appears in, a
timestamp a row did not have in the seed as being one, an etag, a sequence
id, a request id or a shared link's token as being present. A list Postgres
answers in no defined order (the rows of a query without ORDER BY, rows
tied on the ORDER BY's column) is compared as a multiset, where
``KNOWN_UNORDERED`` names it. Exits 1 on any other difference.
"""
import argparse
import importlib.util
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import httpx

HARBOR = Path(__file__).resolve().parent
ROOT = HARBOR.parent
TASKS = HARBOR / "tasks" / "agentdiff"
UPSTREAM = ROOT / "state" / "agentdiff" / "src"
sys.path.insert(0, str(HARBOR))
grade = importlib.util.module_from_spec(
    importlib.util.spec_from_file_location("agentdiff_grade",
                                           HARBOR / "agentdiff_grade.py"))
grade.__spec__.loader.exec_module(grade)
grade.ENGINE = UPSTREAM / "backend" / "src" / "platform" / "evaluationEngine"

SERVICES = {
    "box": {
        "task": "box_132",
        "template": "box_default",
        "user": "27512847635",
        "prefix": "/2.0",
    },
    "slack": {
        "task": "slack_57",
        "template": "slack_bench_v2",
        "user": "U01AGENBOT9",
        "prefix": "/api",
    },
}

ISO = re.compile(
    r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?([+-]\d{2}:\d{2}|Z)?$")
MASKED = {"etag", "sequence_id", "request_id", "box-request-id"}
TOKEN_KEYS = {"url", "download_url"}


def start(argv, marker, env=None, cwd=ROOT):
    """A process that prints ``<marker>=<value>`` once ready; its value."""
    log = tempfile.NamedTemporaryFile(prefix="agentdiff-compare-",
                                      suffix=".log",
                                      delete=False)
    proc = subprocess.Popen(argv,
                            cwd=cwd,
                            env={
                                **os.environ,
                                **(env or {})
                            },
                            stdin=subprocess.PIPE,
                            stdout=subprocess.PIPE,
                            stderr=log,
                            text=True)
    for line in proc.stdout:
        if line.startswith(f"{marker}="):
            return proc, line.strip().split("=", 1)[1], log.name
    proc.wait()
    raise RuntimeError(f"{argv[1]} exited before it was ready; see {log.name}")


class Upstream:
    """Upstream's backend, one environment and run per scenario."""

    def __init__(self, url, service):
        self.url = url
        self.service = service
        self.http = httpx.Client(timeout=120, follow_redirects=False)

    def platform(self, path, body):
        reply = self.http.post(f"{self.url}/api/platform/{path}", json=body)
        reply.raise_for_status()
        return reply.json()

    def open(self):
        cfg = SERVICES[self.service]
        env = self.platform(
            "initEnv", {
                "templateService": self.service,
                "templateName": cfg["template"],
                "impersonateUserId": cfg["user"],
            })
        run = self.platform("startRun", {"envId": env["environmentId"]})
        self.base = f"{self.url}{env['environmentUrl']}"
        self.run_id = run["runId"]
        self.env_id = env["environmentId"]

    def diff(self):
        return self.platform("diffRun", {"runId": self.run_id})["diff"]

    def close(self):
        self.http.delete(f"{self.url}/api/platform/env/{self.env_id}")


class Fake:
    """The kit fake, one run per scenario."""

    def __init__(self, url, state, service, fixture):
        self.url = url
        self.state = Path(state)
        self.service = service
        self.fixture = fixture
        self.http = httpx.Client(timeout=120, follow_redirects=False)
        self.n = 0

    def open(self):
        self.n += 1
        self.run = f"cmp{self.n}"
        reply = self.http.post(f"{self.url}/reset",
                               json={
                                   "run": self.run,
                                   "fixture": self.fixture,
                                   "epoch": "2026-02-02T09:00:00Z"
                               })
        reply.raise_for_status()
        self.base = f"{self.url}/_run/{self.run}"

    def db(self):
        files = list(
            self.state.glob(
                f"mirage-kit-agentdiff_{self.service}-*/{self.run}.db"))
        assert len(files) == 1, files
        return files[0]

    def diff(self, schema):
        import sqlite3
        db = sqlite3.connect(f"file:{self.db()}?mode=ro", uri=True)
        try:
            return grade.diff(db, schema)
        finally:
            db.close()

    def close(self):
        self.http.delete(f"{self.url}/_kit/runs/{self.run}")


def resolve(value, replies):
    """``${n.a.b}`` in a request: the n-th reply's ``a.b``, of this side."""
    if isinstance(value, str):

        def sub(m):
            parts = m.group(1).split(".")
            cur = replies[int(parts[0])]
            for p in parts[1:]:
                cur = cur[int(p)] if isinstance(cur, list) else cur[p]
            return str(cur)

        whole = re.fullmatch(r"\$\{([^}]+)\}", value)
        if whole:
            parts = whole.group(1).split(".")
            cur = replies[int(parts[0])]
            for p in parts[1:]:
                cur = cur[int(p)] if isinstance(cur, list) else cur[p]
            return cur
        return re.sub(r"\$\{([^}]+)\}", sub, value)
    if isinstance(value, list):
        return [resolve(v, replies) for v in value]
    if isinstance(value, dict):
        return {k: resolve(v, replies) for k, v in value.items()}
    return value


def send(http, base, prefix, step, replies):
    method = step["method"]
    path = resolve(step["path"], replies)
    params = resolve(step.get("query"), replies)
    headers = dict(step.get("headers") or {})
    kwargs = {}
    if "json" in step:
        kwargs["content"] = json.dumps(resolve(step["json"], replies)).encode()
        headers.setdefault("content-type", "application/json")
    elif "raw" in step:
        kwargs["content"] = step["raw"].encode() if isinstance(
            step["raw"], str) else step["raw"]
        if step.get("type"):
            headers["content-type"] = step["type"]
    elif "files" in step:
        files = {}
        for name, part in resolve(step["files"], replies).items():
            files[name] = tuple(part) if isinstance(part, list) else part
        kwargs["files"] = files
        kwargs["data"] = resolve(step.get("data") or {}, replies)
    reply = http.request(method,
                         f"{base}{prefix}{path}",
                         params=params,
                         headers=headers,
                         **kwargs)
    ctype = reply.headers.get("content-type", "")
    body = reply.content
    parsed = None
    if "json" in ctype:
        try:
            parsed = json.loads(body)
        except ValueError:
            parsed = None
    return {
        "status": reply.status_code,
        "type": ctype.split(";")[0].strip(),
        "location": reply.headers.get("location"),
        "body":
        parsed if parsed is not None else body.decode("utf-8", "replace"),
        "raw": body,
    }


class Canon:
    """One side's canonical form of its values: new ids by first appearance."""

    def __init__(self, seed_ids, seed_times):
        self.seed_ids = seed_ids
        self.seed_times = seed_times
        self.ids = {}

    def id(self, value):
        if value in self.seed_ids or not re.fullmatch(r"\d{5,}", value):
            return value
        if value not in self.ids:
            self.ids[value] = f"NEW{len(self.ids)}"
        return self.ids[value]

    def __call__(self, value, key=None):
        if isinstance(value, dict):
            return {k: self(v, k) for k, v in value.items()}
        if isinstance(value, list):
            return [self(v) for v in value]
        if isinstance(value, str):
            if key in MASKED:
                return "<masked>"
            if key in TOKEN_KEYS and value.startswith("https://app.box.com/"):
                return "<link>"
            if ISO.match(value):
                return value if value in self.seed_times else "<time>"
            if key is not None and (key == "id" or key.endswith("_id")
                                    or key == "next_marker"):
                return self.id(value)
            # A new row's id inside a text: a path, a message.
            return re.sub(r"(?<![0-9a-fA-F])\d{6,13}(?![0-9a-fA-F])",
                          lambda m: self.id(m.group(0)), value)
        return value


class SlackCanon(Canon):
    """Slack's canonical form: a new message's ts (``1770022801.000000``, a
    permalink's ``p1770022801000000``) and a new channel's id
    (``C``/``D``/``G`` and ten of A-Z0-9) by first appearance; a
    conversation's ``created`` and ``updated`` and users.list's
    ``cache_ts``, which upstream takes from the wall clock, and search's
    random ``iid`` as being present."""

    TS = re.compile(r"(?<![0-9])\d{10}\.\d{6}(?![0-9])")
    LINK = re.compile(r"/p(\d{10})(\d{6})$")
    CHANNEL = re.compile(r"(?<![A-Za-z0-9_])[CDG][A-Z0-9]{10}(?![A-Za-z0-9_])")
    CLOCK = {"created", "updated", "cache_ts"}

    def new(self, value):
        if value in self.seed_ids:
            return value
        if value not in self.ids:
            self.ids[value] = f"NEW{len(self.ids)}"
        return self.ids[value]

    def __call__(self, value, key=None):
        if isinstance(value, dict):
            return {k: self(v, k) for k, v in value.items()}
        if isinstance(value, list):
            return [self(v) for v in value]
        if key in self.CLOCK and isinstance(value, int):
            return "<time>"
        if isinstance(value, str):
            if key == "iid":
                return "<masked>"
            if ISO.match(value):
                return value if value in self.seed_times else "<time>"
            value = self.LINK.sub(
                lambda m: "/p" + self.new(f"{m.group(1)}.{m.group(2)}"),
                value)
            value = self.TS.sub(lambda m: self.new(m.group(0)), value)
            return self.CHANNEL.sub(lambda m: self.new(m.group(0)), value)
        return value


def unordered(value):
    """A value with every list sorted canonically: a multiset."""
    if isinstance(value, dict):
        return {k: unordered(v) for k, v in value.items()}
    if isinstance(value, list):
        return sorted((unordered(v) for v in value),
                      key=lambda v: json.dumps(v, sort_keys=True))
    return value


def seed_values(fixture):
    ids, times = set(), set()
    for table, rows in fixture.items():
        for row in rows:
            for k, v in row.items():
                if isinstance(v, str):
                    if ISO.match(v):
                        times.add(v)
                    elif k == "id" or k.endswith("_id"):
                        ids.add(v)
    return ids, times


def diff_rows(diff, canon):
    """A diff as comparable rows: each table's inserts, updates and deletes,
    canonical, as multisets. A row's ``path`` is compared too."""
    out = {}
    for bucket in ("inserts", "updates", "deletes"):
        rows = []
        for row in diff.get(bucket, []):
            rows.append(canon(grade.jsonable(row)))
        out[bucket] = unordered(rows)
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("scenarios", nargs="*")
    parser.add_argument("--service", default="box")
    parser.add_argument("-v", "--verbose", action="store_true")
    args = parser.parse_args()
    cfg = SERVICES[args.service]
    calls = importlib.util.module_from_spec(
        importlib.util.spec_from_file_location(
            "calls", HARBOR / "agentdiff_calls" / f"{args.service}.py"))
    calls.__spec__.loader.exec_module(calls)
    scenarios = {
        name: steps
        for name, steps in calls.SCENARIOS.items()
        if not args.scenarios or name in args.scenarios
    }
    task = TASKS / cfg["task"]
    fixture_file = (task / "environment" / "kit" /
                    f"agentdiff_{args.service}.json")
    fixture = json.loads(fixture_file.read_text())
    schema = json.loads((task / "tests" / "schema.json").read_text())
    seed_ids, seed_times = seed_values(fixture)
    expectations = {
        t.name: json.loads((t / "tests" / "expected.json").read_text())
        for t in sorted(TASKS.iterdir())
        if t.is_dir() and json.loads((t / "tests" / "schema.json"
                                      ).read_text())["service"] == args.service
    }

    root = Path(tempfile.mkdtemp(prefix="agentdiff-compare-"))
    (root / "fixtures" / f"agentdiff_{args.service}").mkdir(parents=True)
    (root / "fixtures" / f"agentdiff_{args.service}" /
     "seed.json").write_bytes(fixture_file.read_bytes())
    project = f"vfsbench-agentdiff-compare-{os.getpid()}"
    backend, url, blog = start([
        "node", "agentdiff/backend.ts", "--project", project, "--seed",
        args.service
    ], "AGENTDIFF_URL")
    fake_proc, ready, flog = start([
        "node", "harbor/fakes.ts", "--service", f"agentdiff_{args.service}",
        "--root",
        str(root), "--fixture", "seed", "--log",
        str(root / "fake.log")
    ], "FAKE")
    ready = json.loads(ready)
    compiler = grade.module("compiler")
    engine = grade.module("assertion")
    up = Upstream(url, args.service)
    fake = Fake(ready["url"], ready["state"], args.service, "seed")
    differences = 0
    requests = 0
    try:
        for name, steps in scenarios.items():
            up.open()
            fake.open()
            canon = SlackCanon if args.service == "slack" else Canon
            up_canon = canon(seed_ids, seed_times)
            fk_canon = canon(seed_ids, seed_times)
            up_replies, fk_replies = [], []
            problems = []
            for i, step in enumerate(steps):
                requests += 1
                a = send(up.http, up.base, cfg["prefix"], step, up_replies)
                b = send(fake.http, fake.base, cfg["prefix"], step, fk_replies)
                up_replies.append(a["body"])
                fk_replies.append(b["body"])
                ca = {k: a[k] for k in ("status", "type", "body")}
                cb = {k: b[k] for k in ("status", "type", "body")}
                ca["location"] = (a["location"] or "").replace(
                    up.base, "").replace(
                        f"/api/env/{up.env_id}/services/{args.service}", "")
                cb["location"] = (b["location"]
                                  or "").replace(fake.base, "").replace(
                                      f"/_run/{fake.run}", "")
                ca, cb = up_canon(ca), fk_canon(cb)
                if step.get("unordered"):
                    ca, cb = unordered(ca), unordered(cb)
                if ca != cb:
                    problems.append((i, step, ca, cb))
                elif args.verbose:
                    print(f"  ok {name}[{i}] {step['method']} "
                          f"{step['path']} {a['status']}")
            up_diff = up.diff()
            mine = fake.diff(schema)
            da = diff_rows(up_diff, up_canon)
            db = diff_rows(mine, fk_canon)
            if da != db:
                problems.append(("diff", None, da, db))
            # Every task's evaluation of this diff: upstream's engine on
            # upstream's diff (diffRun's JSON, which the engine compares as
            # it compares datetimes, by their isoformat) and on the grader's.
            for tid, expected in expectations.items():
                spec = compiler.DSLCompiler().compile(expected)
                theirs = engine.AssertionEngine(spec).evaluate(up_diff)
                ours = engine.AssertionEngine(spec).evaluate(mine)
                ka = (theirs["passed"], theirs["score"]["passed"],
                      theirs["score"]["total"])
                kb = (ours["passed"], ours["score"]["passed"],
                      ours["score"]["total"])
                if ka != kb:
                    problems.append(
                        ("eval", tid, theirs["failures"], ours["failures"]))
            for p in problems:
                differences += 1
                i, step, ca, cb = p
                where = ("diff" if i == "diff" else
                         f"evaluation of {step}" if i == "eval" else
                         f"[{i}] {step['method']} {step['path']}")
                print(f"DIFF {name} {where}")
                for side, value in (("upstream", ca), ("fake", cb)):
                    text = json.dumps(value,
                                      sort_keys=True,
                                      ensure_ascii=False)
                    print(f"   {side + ':':9} {text[:3000]}")
            status = "FAIL" if problems else "ok"
            print(f"{status} {name} ({len(steps)} requests)")
            up.close()
            fake.close()
    finally:
        for proc in (fake_proc, backend):
            proc.stdin.close()
            proc.terminate()
            try:
                proc.wait(timeout=60)
            except subprocess.TimeoutExpired:
                proc.kill()
    print(f"{requests} requests, {differences} differences")
    return 1 if differences else 0


if __name__ == "__main__":
    sys.exit(main())
