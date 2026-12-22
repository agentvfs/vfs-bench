"""Write the committed Agent-Diff tasks from upstream, or check them.

    python3 -I agentdiff/setup.py                     # upstream, into state/
    uv run --project agentdiff python -I harbor/agentdiff.py \
        [--check] [task ...]
    uv run --project agentdiff python -I harbor/agentdiff.py --site

Each task under ``harbor/tasks/agentdiff/<test id>/`` is one row of
upstream's ``datasets/agent-diff-bench/all_numbered.jsonl``
(agent-diff-bench/agent-diff @ ``3bb9c40``, MIT), for the services ported
here (``SERVICES``). Its files are generated from upstream but for the
solutions, which are ours:

- ``instruction.md``: upstream's ReAct system prompt up to its reply format,
  with the service's CLI named where upstream names its base URL (as the
  pre-Harbor port, ``agentdiff/index.ts``, words it), where the service's
  files are mounted, then the row's question, verbatim.
- ``task.toml``: the row's metadata.
- ``environment/mirage.yaml``: the service's kit fake
  (``mocks/agentdiff_<service>``), its CLI generated from the service's API
  description (``tools.json``, ``harbor/tools.ts``), its files' mount, and
  what the verifier's VM gets: upstream's evaluator and its packages.
- ``environment/kit/agentdiff_<service>.json``: the run's seed, upstream's
  seed template (``backend/seeds/<service>/<template>.json``) as upstream's
  seed script inserts it into Postgres, column by column; not committed
  (``tasks/agentdiff/.gitignore``).
- ``environment/tools.json`` and ``environment/<service>-openapi.json``: the
  CLI, the operations the replica serves of the service's own OpenAPI
  description.
- ``tests/test.sh``, ``tests/grade.py`` (``agentdiff_grade.py``),
  ``tests/expected.json`` (the row's ``answer``) and ``tests/schema.json``
  (each table's columns and their types): upstream's evaluator over the
  run's diff. It needs ``MicrosandboxVerifier`` (``agentdiff.yaml``).
- ``solution/solve.sh``: the oracle, where we wrote one (``SOLUTIONS``).

It also writes what the fakes are made from: each service's Prisma schema
(``mocks/agentdiff_<service>/agentdiff_<service>.prisma``) and column types
(``schema.json`` beside it), from upstream's SQLAlchemy models, so each
table and column is upstream's, by name and in order.

``--check`` writes nothing and exits 1 if a file differs from what upstream
gives, if a task's solution is missing, or if a file is unaccounted for.
``--site`` installs the evaluator's packages for the VM's Linux, into
``state/harbor/site/agentdiff``.
"""
import argparse
import importlib
import json
import platform
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

HARBOR = Path(__file__).resolve().parent
ROOT = HARBOR.parent
STATE = ROOT / "state" / "agentdiff"
UPSTREAM = STATE / "src"
BACKEND = UPSTREAM / "backend"
OUT = HARBOR / "tasks" / "agentdiff"
SOLUTIONS = HARBOR / "agentdiff_solutions"
MOCKS = ROOT / "mocks"
SITE = ROOT / "state" / "harbor" / "site" / "agentdiff"
GRADE = HARBOR / "agentdiff_grade.py"
COMMIT = "3bb9c40"
# What the evaluator's compiler imports beyond the standard library, at
# agentdiff/requirements.txt's pin (upstream's pyproject, resolved).
PACKAGES = ["jsonschema==4.26.0"]
# A run's clock, which upstream reads from the wall: after the seed's
# newest row (2026-01-18).
EPOCH = "2026-02-02T09:00:00Z"


class Service:
    """A ported service: upstream's models, seed and API description."""

    def __init__(self,
                 name,
                 title,
                 description,
                 models,
                 tables,
                 template,
                 user,
                 cli,
                 mount,
                 api="/2.0",
                 openapi=None):
        self.name = name
        self.title = title
        self.description = description
        self.models = models
        self.tables = tables
        self.template = template
        self.user = user
        self.cli = cli
        # The account's files as a mount (its Mirage vfs), or None.
        self.mount = mount
        # Where the service's API is, under the run's URL.
        self.api = api
        # The CLI's API description, from the service's own.
        self.openapi = openapi

    @property
    def fake(self):
        return f"agentdiff_{self.name}"


SERVICES = {
    "box":
    Service(
        name="box",
        title="Box",
        # Upstream's notebook names the service; the pre-Harbor port's
        # session lines describe it.
        description="Box cloud storage and file management API",
        models=("src.services.box.database.base",
                "src.services.box.database.schema"),
        # utils/seed_box_template.py's TABLE_ORDER.
        tables=[
            "box_users", "box_collections", "box_folders", "box_files",
            "box_file_versions", "box_file_contents", "box_comments",
            "box_tasks", "box_task_assignments", "box_hubs", "box_hub_items"
        ],
        template="box_default",
        user="27512847635",
        cli="box",
        mount="/box"),
    "slack":
    Service(
        name="slack",
        title="Slack",
        description="Slack workspace messaging API",
        models=("src.services.slack.database.base",
                "src.services.slack.database.schema"),
        # Every table of the models, in their order, as create_all makes
        # them and upstream's differ diffs them.
        tables=[
            "users", "teams", "channels", "messages", "channel_members",
            "user_roles", "message_reactions", "team_roles", "team_settings",
            "files", "user_settings", "file_messages", "user_teams",
            "user_mentions", "message_edits"
        ],
        template="slack_bench_v2",
        user="U01AGENBOT9",
        cli="slack",
        mount=None,
        api="/api"),
}


def rows():
    path = UPSTREAM / "datasets" / "agent-diff-bench" / "all_numbered.jsonl"
    out = {}
    for line in path.read_text().splitlines():
        if line.strip():
            row = json.loads(line)
            out[row["test_id"]] = row
    return out


# --- Tables ---------------------------------------------------------------


def metadata(service):
    if str(BACKEND) not in sys.path:
        sys.path.insert(0, str(BACKEND))
    base = importlib.import_module(service.models[0])
    importlib.import_module(service.models[1])
    return base.Base.metadata


def kind(column):
    """A column's type, as the fake keeps it and the grader reads it back."""
    name = type(column.type).__name__
    if name in ("String", "Text", "VARCHAR", "Enum", "Unicode"):
        return "str"
    if name in ("Integer", "SmallInteger", "BigInteger"):
        return "int"
    if name == "Boolean":
        return "bool"
    if name == "DateTime":
        return "datetimetz" if column.type.timezone else "datetime"
    if name == "Date":
        return "date"
    if name in ("JSONB", "JSON"):
        return "json"
    if name == "LargeBinary":
        return "bytes"
    if name == "Float":
        return "float"
    if name == "Numeric":
        return "decimal"
    if name == "ARRAY":
        return "array"
    if name in ("UUID", "Uuid"):
        return "uuid"
    raise ValueError(f"{column.table.name}.{column.name}: type {name}")


def default_of(column, which):
    """A column's Python-side default or onupdate, as the fake applies it."""
    d = getattr(column, which)
    if d is None:
        return None
    if type(d).__name__ == "ScalarElementColumnDefault":
        return {"value": d.arg}
    if type(d).__name__ == "CallableColumnDefault":
        fn = d.arg
        name = getattr(fn, "__wrapped__", fn)
        qual = getattr(name, "__qualname__", "")
        # datetime.now is UTC's wall time in upstream's image (no TZ).
        if qual in ("datetime.utcnow", "datetime.now", "list", "dict"):
            return {"call": qual}
        raise ValueError(f"{column.table.name}.{column.name}: default {qual}")
    raise ValueError(
        f"{column.table.name}.{column.name}: default {type(d).__name__}")


def server_default(column):
    """A server default, which an INSERT that leaves the column out gets."""
    text = str(column.server_default.arg)
    if kind(column) == "bool" and text in ("true", "false"):
        return text == "true"
    raise ValueError(f"{column.table.name}.{column.name}: server default "
                     f"{text}")


def schema_json(service):
    """Each table's columns in order, their types, keys and ORM defaults."""
    meta = metadata(service)
    tables = {}
    for name in service.tables:
        table = meta.tables[name]
        cols = []
        for c in table.columns:
            col = {"name": c.name, "kind": kind(c)}
            if c.primary_key:
                col["pk"] = True
            d = default_of(c, "default")
            if d is not None:
                col["default"] = d
            u = default_of(c, "onupdate")
            if u is not None:
                col["onupdate"] = u
            if c.server_default is not None:
                col["server_default"] = server_default(c)
            cols.append(col)
        tables[name] = cols
    return {"service": service.name, "tables": tables}


PRISMA = {
    "str": "String",
    "int": "BigInt",
    "bool": "Boolean",
    "datetime": "String",
    "datetimetz": "String",
    "date": "String",
    "json": "String",
    "bytes": "Bytes",
    "float": "Float",
    "decimal": "String",
    "array": "String",
    "uuid": "String",
}


def prisma(service, schema):
    out = [
        f"// The {service.fake} fake's tables: Agent-Diff's "
        f"{service.title} replica",
        f"// (agent-diff-bench/agent-diff @ {COMMIT}, MIT,",
        f"// backend/{service.models[1].replace('.', '/')}.py), "
        "one SQLite file per run.",
        "//",
        "// Generated by harbor/agentdiff.py from upstream's SQLAlchemy "
        "models: each",
        "// table and column is upstream's, by name and in order, so "
        "upstream's",
        "// evaluator diffs a run's rows as it diffs upstream's. "
        "Types are as the fake",
        "// keeps them (schema.json beside this file names each column's): a",
        "// timestamp is Python's isoformat of what psycopg2 reads back, "
        "JSONB its",
        "// JSON text, a boolean 0 or 1. Every column but the key may be "
        "NULL, as",
        "// upstream's seed leaves the ones it does not name. "
        "The last models are",
        "// the fake's own (mocks/agentdiff/store.ts).",
        "",
        "datasource db {",
        '  provider = "sqlite"',
        '  url      = env("INTEG_DB_URL")',
        "}",
        "",
        "generator client {",
        '  provider = "prisma-client-js"',
        '  output   = "client"',
        "}",
    ]
    for table, cols in schema["tables"].items():
        out.append("")
        out.append(f"model {table} {{")
        pk = [c["name"] for c in cols if c.get("pk")]
        width = max(len(c["name"]) for c in cols)
        for c in cols:
            t = PRISMA[c["kind"]]
            if len(pk) == 1 and c.get("pk"):
                t += " @id"
            elif not c.get("pk"):
                t += "?"
            out.append(f"  {c['name'].ljust(width)} {t}")
        if len(pk) > 1:
            out.append(f"\n  @@id([{', '.join(pk)}])")
        out.append("}")
    out += [
        "",
        "// The run's environment: the user upstream's environment "
        "impersonates.",
        "model agentdiff_env {",
        "  name  String @id",
        "  value String",
        "}",
        "",
        "// A seeded content row's bytes, by its file under upstream's "
        "backend/",
        "// (seeds/<service>/...), read there rather than copied into "
        "each run.",
        "model agentdiff_blob {",
        "  table String",
        "  id    String",
        "  path  String",
        "",
        "  @@id([table, id])",
        "}",
        "",
    ]
    return "\n".join(out)


# --- Seeds ----------------------------------------------------------------


def pg_timestamp(value):
    """A seed's timestamp as Postgres keeps it in a ``timestamp without time
    zone`` column, read back as psycopg2 reads it: the offset of the text is
    ignored, not applied."""
    text = value.strip().replace("Z", "+00:00")
    parsed = datetime.fromisoformat(text)
    return parsed.replace(tzinfo=None).isoformat()


def stored(table, col, value):
    """A seed value as upstream's INSERT leaves it, in the fake's form."""
    k = col["kind"]
    if value is None:
        return None
    if k == "str":
        if isinstance(value, bool):
            return "true" if value else "false"
        return str(value)
    if k == "int":
        return int(value)
    if k == "bool":
        return bool(value)
    if k == "datetime":
        return pg_timestamp(value)
    if k == "json":
        return json.dumps(value, ensure_ascii=False)
    raise ValueError(f"{table}.{col['name']}: seed value of kind {k}")


def box_paths(seed):
    """utils/seed_box_template.py's ``_compute_materialized_paths``."""
    folders = seed.get("box_folders", [])
    if not folders:
        return
    by_id = {f["id"]: f for f in folders}
    cache = {}

    def path(folder_id):
        if folder_id in cache:
            return cache[folder_id]
        rec = by_id.get(folder_id)
        if rec is None or rec.get("parent_id") is None:
            cache[folder_id] = "/"
            return "/"
        pid = rec["parent_id"]
        cache[folder_id] = f"{path(pid)}{pid}/"
        return cache[folder_id]

    for f in folders:
        f["path"] = path(f["id"])
    for f in seed.get("box_files", []):
        pid = f.get("parent_id")
        f["path"] = f"{path(pid)}{pid}/" if pid else "/"


def fixture(service, schema):
    """The run's seed: the template's rows as upstream's seed script inserts
    them, and the fake's own rows (the impersonated user, the seed's file
    contents by path)."""
    seed = json.loads((BACKEND / "seeds" / service.name /
                       f"{service.template}.json").read_text())
    blobs = []
    if service.name == "box":
        contents = []
        for version in seed.get("box_file_versions", []):
            local = version.pop("local_path", None)
            if local is None:
                continue
            rel = local.replace("examples/box/seeds/", "seeds/box/", 1)
            if not (BACKEND / rel).is_file():
                raise FileNotFoundError(f"seed file {rel} is missing")
            contents.append({"id": version["id"], "version_id": version["id"]})
            blobs.append({
                "table": "box_file_contents",
                "id": version["id"],
                "path": rel
            })
        seed.setdefault("box_file_contents", []).extend(contents)
        box_paths(seed)
    out = {}
    for table in service.tables:
        records = seed.get(table) or []
        if not records:
            continue
        cols = {c["name"]: c for c in schema["tables"][table]}
        made = []
        for record in records:
            row = {
                name: stored(table, cols[name], value)
                for name, value in record.items()
            }
            # What the INSERT leaves out gets the column's server default.
            for name, col in cols.items():
                if name not in row and "server_default" in col:
                    row[name] = col["server_default"]
            made.append(row)
        out[table] = made
    out["agentdiff_env"] = [{
        "name": "impersonate_user_id",
        "value": service.user
    }]
    if blobs:
        out["agentdiff_blob"] = blobs
    return out


# --- The CLI --------------------------------------------------------------

METHODS = ("get", "post", "put", "patch", "delete")


def shape(method, path):
    return f"{method.upper()} {re.sub(r'{[^}]+}', '{}', path)}"


def refs(value, found):
    if isinstance(value, dict):
        ref = value.get("$ref")
        if isinstance(ref, str) and ref.startswith("#/components/"):
            found.add(tuple(ref.split("/")[2:4]))
        for v in value.values():
            refs(v, found)
    elif isinstance(value, list):
        for v in value:
            refs(v, found)


def box_openapi():
    """Box's API description for the operations the replica serves, as the
    pre-Harbor port made it (agentdiff/index.ts): the main description and
    the 2025.0 one for Box Hubs, which the main one lacks, each path's
    operations kept where routes.py serves them, and the components they
    reach."""
    routes = (BACKEND / "src" / "services" / "box" / "api" /
              "routes.py").read_text()
    served = {
        shape(m.group(2), m.group(1))
        for m in re.finditer(
            r'Route\(\s*"([^"]+)",\s*\w+,\s*methods=\["(\w+)"\]', routes)
    }
    main = json.loads((STATE / "box-openapi.json").read_text())
    hubs = json.loads((STATE / "box-openapi-v2025.0.json").read_text())
    paths = {**hubs["paths"], **main["paths"]}
    components = {}
    for part in ("schemas", "parameters"):
        components[part] = {
            **hubs.get("components", {}).get(part, {}),
            **main.get("components", {}).get(part, {})
        }
    # Of each operation, what clis/openapi.ts makes its command from: not its
    # responses, which the CLI prints as they come.
    keys = ("summary", "description", "operationId", "parameters",
            "requestBody")
    kept = {}
    for path, item in paths.items():
        ops = {
            m: {
                k: op[k]
                for k in keys if k in op
            }
            for m, op in item.items()
            if m in METHODS and shape(m, path) in served
        }
        if ops:
            kept[path] = ops
    # The components the kept operations reach, and theirs.
    need = set()
    refs(kept, need)
    done = set()
    while need - done:
        for part, name in sorted(need - done):
            done.add((part, name))
            refs(components.get(part, {}).get(name), need)
    out_components = {}
    for part, name in sorted(done):
        if name in components.get(part, {}):
            out_components.setdefault(part, {})[name] = components[part][name]
    missing = served - {shape(m, p) for p, item in kept.items() for m in item}
    # /files/{}/download is the replica's own target of the content
    # redirect, which Box's API does not describe.
    if missing - {"GET /files/{}/download"}:
        raise ValueError(f"Box's description lacks {sorted(missing)}")
    return {"paths": kept, "components": out_components}


def slack_openapi():
    """Slack's Web API description (slackapi/slack-api-specs, Swagger 2.0)
    for the methods the replica serves (api/methods.py's SLACK_HANDLERS),
    as an OpenAPI 3 description clis/openapi.ts reads: each method's query
    parameters as they are, its form parameters as a JSON body (the
    replica reads a JSON body first), and its auth token left out, since
    the fake answers as the run's user. A command is named by its method
    (``chat.postMessage`` is ``chat-postmessage``), not by its summary,
    which Slack writes as a sentence; the summary leads its description.
    A ``number`` parameter is a string: Slack's are timestamps
    (``1706110000.000100``), which a number would round."""
    spec = json.loads((STATE / "slack-web-openapi-v2.json").read_text())
    methods = (BACKEND / "src" / "services" / "slack" / "api" /
               "methods.py").read_text()
    served = re.findall(r'^    "([a-zA-Z]+\.[a-zA-Z]+)": \w+,', methods, re.M)
    paths = {}
    for method in served:
        item = spec["paths"].get(f"/{method}")
        # search.all: Slack's description has no such method.
        if item is None:
            continue
        ops = {}
        for verb, op in item.items():
            if verb not in METHODS:
                continue
            query, body, need = [], {}, []
            for p in op.get("parameters", []):
                if p["name"] == "token":
                    continue
                schema = {"type": "string" if p.get("type") == "number"
                          else p.get("type", "string")}
                if p.get("description"):
                    schema["description"] = p["description"]
                if p["in"] == "query":
                    q = {"name": p["name"], "in": "query", "schema": schema}
                    if p.get("required"):
                        q["required"] = True
                    if p.get("description"):
                        q["description"] = p["description"]
                    query.append(q)
                elif p["in"] == "formData":
                    body[p["name"]] = schema
                    if p.get("required"):
                        need.append(p["name"])
            first = (op.get("description") or "").strip().split("\n\n")[0]
            text = op.get("summary", "")
            if first and first != text:
                text = f"{text} {first}".strip()
            out = {"operationId": method, "description": text,
                   "parameters": query}
            if body:
                out["requestBody"] = {
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "properties": body,
                                **({"required": need} if need else {})
                            }
                        }
                    }
                }
            ops[verb] = out
        paths[f"/{method}"] = ops
    return {"paths": paths, "components": {}}


OPENAPI = {"box": box_openapi, "slack": slack_openapi}


def tools_json(service):
    return [{
        "name": service.cli,
        "description": f"The {service.description}.",
        "openapi": f"{service.cli}-openapi.json"
    }]


# --- A task ---------------------------------------------------------------


def instruction(service, row):
    """Upstream's ReAct prompt up to its reply format, as the pre-Harbor
    port words it for its CLI (agentdiff/index.ts), then the question."""
    lines = [
        "You are an AI assistant that completes tasks by interacting with "
        "APIs via bash commands.",
        "",
        "## Current Session",
        f"- **Service**: {service.title}",
        f"- **Description**: {service.description}",
        f"- **CLI**: `{service.cli}`, one command per API operation; "
        f"`{service.cli} --help` lists them.",
        *([] if service.mount is None else [
            "- **Files**: the account's files are also mounted at "
            f"`{service.mount}`."
        ]),
        "",
        "## Environment",
        f"- You are authenticated as a user in the {service.title} "
        "workspace/account.",
        "- Authentication is handled automatically.",
        f"- If you are not sure how to use the {service.title} API, explore "
        "the commands, their parameters, and learn how they work.",
        "",
        "## Rules",
        "1. Parse API responses carefully - extract IDs and data needed for "
        "subsequent calls.",
        "2. If a command fails, analyze the error and try a different "
        "approach.",
        "3. Only finish when the task is fully completed (not just when "
        "you've gathered information).",
        "",
        "## Task",
        "",
        row["question"],
    ]
    return "\n".join(lines) + "\n"


def toml_string(text):
    return json.dumps(text, ensure_ascii=False)


def task_toml(service, row):
    info = json.loads(row["info"])
    upstream = (f"agent-diff-bench/agent-diff@{COMMIT} "
                f"datasets/agent-diff-bench/all_numbered.jsonl "
                f"{row['test_id']}")
    return f"""version = "1.0"

[metadata]
upstream = {toml_string(upstream)}
name = {toml_string(row["test_name"])}
service = {toml_string(service.name)}
seed_template = {toml_string(info["seed_template"])}
task_horizon = {int(row["task_horizon"])}
operation_type = {toml_string(row["operation_type"])}
entity_scope = {toml_string(row["entity_scope"])}
information_availability = {toml_string(row["information_availability"])}
prompt_ambiguity = {toml_string(row["prompt_ambiguity"])}
category = "tool-use"

[verifier]
# The evaluator takes seconds; a hung microVM fails the trial soon, to be \
rerun.
timeout_sec = 120.0

[agent]
timeout_sec = 1800.0

[environment]
build_timeout_sec = 300.0
cpus = 1
memory_mb = 2048
storage_mb = 4096
# The agent reaches the service through its CLI and mount alone; curl and
# wget are off (environment/mirage.yaml).
allow_internet = false
"""


def mirage_yaml(service, row):
    state = f"/var/lib/mock-data/{service.fake}/{service.fake}.db"
    url = "${" + service.fake.upper() + "_URL}"
    files = (["and the", f"# account's files at {service.mount}. "]
             if service.mount is not None else ["", "# "])
    reached = (f"{service.cli} CLI and {service.mount}"
               if service.mount is not None else f"{service.cli} CLI")
    lines = [
        f"# {row['test_id']}, Agent-Diff's {service.title} task, on "
        "vfsbench_harbor's mirage",
        "# environment (harbor/agentdiff.py writes it).",
        "#",
        f"# The service is the {service.fake} kit fake (mocks/{service.fake}),"
        " a TypeScript",
        "# port of upstream's replica, its run seeded with upstream's "
        f"{service.template}",
        "# template (kit/, written from upstream, not committed) and acting "
        "as the",
        f"# template's user. The agent reaches it through the `{service.cli}`"
        " CLI, made from",
        "# the service's own API description (tools.json, harbor/tools.ts)"
        + (", " + files[0] if service.mount is not None else "."),
        files[1] + "The verifier's VM gets the "
        "run's SQLite and",
        "# upstream's evaluator (agentdiff_grade.py).",
        "fakes:",
        f"  {service.fake}:",
        f"    fixture: kit/{service.fake}.json",
        f"    epoch: '{EPOCH}'",
        f"    state: {state}",
        "tools:",
        "  file: tools.json",
        f"  dispatches: /var/lib/mock-data/{service.fake}/dispatches.jsonl",
        "workspace:",
        "  profiles:",
        "    default:",
        "      commands:",
        "        deny:",
        "        - commands: [curl, wget]",
        f"          reason: the service is reached through the {reached}",
        "  clis:",
        f"    {service.cli}: {{cli: {service.cli}, config: "
        f"{{url: '{url}{service.api}'}}}}",
    ]
    if service.mount is not None:
        lines += [
            "  mounts:",
            f"    {service.mount}:",
            "      vfs: box",
            "      mode: write",
            "      # A placeholder, not a credential: Mirage's box mount "
            "wants a token,",
            "      # and the fake answers as the run's user whatever it is "
            "sent.",
            f"      config: {{endpoint: '{url}', accessToken: placeholder}}",
        ]
    lines += [
        "verifier:",
        "  copy:",
        "    /opt/agentdiff/evaluationEngine: "
        "${STATE}/agentdiff/src/backend/src/platform/evaluationEngine",
        "    /opt/agentdiff/site: ${STATE}/harbor/site/agentdiff",
    ]
    if service.mount is not None:
        lines.append(f"  omit: [{service.mount}]")
    return "\n".join(lines) + "\n"


TEST_SH = """#!/usr/bin/env bash
# Upstream's evaluator on the diff the trial's run of the fake ends with \
(grade.py).
set -euo pipefail
mkdir -p /logs/verifier
python3 /tests/grade.py
"""


def expected(test_id, row):
    service = SERVICES[row["service"]]
    schema = schema_json(service)
    answer = json.loads(row["answer"])
    out = {
        "instruction.md":
        instruction(service, row).encode(),
        "task.toml":
        task_toml(service, row).encode(),
        "environment/mirage.yaml":
        mirage_yaml(service, row).encode(),
        f"environment/kit/{service.fake}.json":
        (json.dumps(fixture(service, schema), ensure_ascii=False, indent=1) +
         "\n").encode(),
        "environment/tools.json":
        (json.dumps(tools_json(service), indent=1) + "\n").encode(),
        f"environment/{service.cli}-openapi.json":
        (json.dumps(OPENAPI[service.name](), ensure_ascii=False) +
         "\n").encode(),
        "tests/test.sh":
        TEST_SH.encode(),
        "tests/grade.py":
        GRADE.read_bytes(),
        "tests/expected.json":
        (json.dumps(answer, ensure_ascii=False, indent=1) + "\n").encode(),
        "tests/schema.json": (json.dumps(schema, indent=1) + "\n").encode(),
    }
    solve = SOLUTIONS / f"{test_id}.sh"
    if solve.is_file():
        out["solution/solve.sh"] = solve.read_bytes()
    return out


def mock_files(service):
    schema = schema_json(service)
    base = MOCKS / service.fake
    return {
        base / f"{service.fake}.prisma": prisma(service, schema).encode(),
        base / "schema.json": (json.dumps(schema, indent=1) + "\n").encode(),
    }


JOB = HARBOR / "agentdiff.yaml"


def job_yaml(tasks):
    lines = [
        "# The Agent-Diff tasks (harbor/tasks/agentdiff/, which "
        "harbor/agentdiff.py",
        "# writes), on the mirage environment, each trial's verifier in a "
        "microVM of",
        "# its own: upstream's evaluator on the diff the trial's run of the "
        "fake ends",
        "# with. From vfs-bench-2/, after",
        "# `uv run --project agentdiff python -I harbor/agentdiff.py "
        "[--site]`:",
        "#   uv run --project harbor harbor run -y -c harbor/agentdiff.yaml "
        "-a oracle -n 4 -o state/harbor/jobs-agentdiff",
        "environment:",
        "  import_path: vfsbench_harbor:MirageEnvironment",
        "verifier:",
        "  import_path: vfsbench_harbor:MicrosandboxVerifier",
        "tasks:",
    ]
    lines += [f"  - path: harbor/tasks/agentdiff/{t}" for t in tasks]
    return ("\n".join(lines) + "\n").encode()


GITIGNORE = (b"# Made from upstream's seed templates, which "
             b"harbor/agentdiff.py writes again\n"
             b"# from the pinned checkout (180 KB a task), and the CLI's API "
             b"description\n"
             b"# (90 KB a task).\n"
             b"*/environment/kit/\n"
             b"*/environment/*-openapi.json\n")


def site():
    """The evaluator's packages for the VM: CPython 3.12 on Linux, the
    host's architecture, as msb boots its image."""
    arch = {
        "arm64": "aarch64",
        "aarch64": "aarch64"
    }.get(platform.machine(), "x86_64")
    return subprocess.run([
        "uv", "pip", "install", "--quiet", "--target",
        str(SITE), "--python-version", "3.12", "--python-platform",
        f"{arch}-manylinux_2_28", "--only-binary", ":all:", *PACKAGES
    ]).returncode


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--site", action="store_true")
    parser.add_argument("tasks", nargs="*")
    args = parser.parse_args()
    if args.site:
        return site()
    table = rows()
    ported = sorted((t for t, r in table.items() if r["service"] in SERVICES),
                    key=lambda t: (t.split("_")[0], int(t.split("_")[1])))
    tasks = args.tasks or ported
    failed = 0

    def put(path, data, label):
        nonlocal failed
        if args.check:
            if not path.is_file():
                print(f"FAIL {label}: missing")
                failed += 1
            elif path.read_bytes() != data:
                print(f"FAIL {label}: differs from upstream's")
                failed += 1
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
            if path.suffix == ".sh":
                path.chmod(0o755)

    if not args.tasks:
        for service in SERVICES.values():
            for path, data in mock_files(service).items():
                put(path, data, str(path.relative_to(ROOT)))
        put(JOB, job_yaml(ported), str(JOB.relative_to(ROOT)))
        put(OUT / ".gitignore", GITIGNORE, "tasks/agentdiff/.gitignore")
        if not args.check:
            # A task no longer ported goes.
            for old in OUT.iterdir() if OUT.is_dir() else []:
                if old.is_dir() and old.name not in ported:
                    raise SystemExit(f"{old} is not a ported task")
    for test_id in tasks:
        if test_id not in ported:
            raise SystemExit(f"{test_id} is not a ported task")
        target = OUT / test_id
        files = expected(test_id, table[test_id])
        problems = []
        for rel, data in files.items():
            path = target / rel
            if args.check:
                if not path.is_file():
                    problems.append(f"{rel} is missing")
                elif path.read_bytes() != data:
                    problems.append(f"{rel} differs from upstream's")
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
                if rel.endswith(".sh"):
                    path.chmod(0o755)
        for path in sorted(target.rglob("*")):
            rel = path.relative_to(target).as_posix()
            if path.is_file() and rel not in files:
                problems.append(f"{rel} is not generated")
        failed += bool(problems)
        status = "FAIL" if problems else ("ok" if args.check else "written")
        print(f"{status} {test_id}")
        for problem in problems:
            print(f"    {problem}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
