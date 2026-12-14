import argparse
import ast
import inspect
import json
import re
import sys
from pathlib import Path

from pydantic import Field, create_model

HERE = Path(__file__).resolve().parent
REFERENCE = HERE / "graders/reference"
TEST_SH = HERE.parents[1] / "formats/harbor/test.sh"
sys.path[:0] = [str(HERE.parent), str(HERE / "graders"), str(REFERENCE)]
from automationbench.tools.api import API_TOOLS  # noqa: E402
from automationbench.tools.api.fetch import fetch_tool_parameters  # noqa: E402
from engine import REVISION, make_fixture  # noqa: E402
from layout import placed  # noqa: E402

DOMAINS = ("finance", "hr", "marketing", "operations", "sales", "support")
COMMANDS = {
    "api_search": "search",
    "api_fetch": "fetch",
    "base64_encode": "base64-encode",
    "get_current_time": "get-current-time",
}


class _Prompt(ast.NodeTransformer):

    def __init__(self, value):
        self.value = value

    def visit_Name(self, node):
        return self.value if node.id == "SYSTEM_PROMPT" else node


def rows():
    # The pinned builders return literal dictionaries. Read their data without
    # importing Hugging Face datasets or installing the model evaluation stack.
    tasks = {}
    for domain in DOMAINS:
        path = REFERENCE / "automationbench/domains" / domain / "tasks.py"
        module = ast.parse(path.read_bytes(), filename=str(path))
        prompt = next(
            n.value for n in module.body
            if isinstance(n, ast.Assign) and isinstance(
                n.targets[0], ast.Name) and n.targets[0].id == "SYSTEM_PROMPT")
        builders = [
            n for n in module.body if isinstance(n, ast.FunctionDef)
            and n.name.startswith("get_") and n.name.endswith("_task")
        ]
        if len(builders) != 5:
            raise ValueError(f"Expected five public tasks in {path}")
        for builder in builders:
            statement, = builder.body
            if not isinstance(statement, ast.Return):
                raise ValueError(f"Expected a literal task in {builder.name}")
            row = ast.literal_eval(_Prompt(prompt).visit(statement.value))
            name = row.pop("task")
            slug = name.replace(".", "-").replace("_", "-")
            if not re.fullmatch(rf"{domain}\.[a-z0-9_]+",
                                name) or slug in tasks:
                raise ValueError(f"Invalid or duplicate task name {name}")
            row["info"]["task_name"] = name
            tasks[slug] = row
    return tasks


def tool_schema(function):
    name = function.__name__
    doc = inspect.getdoc(function).split("\n\nReturns:", 1)[0]
    description, _, arguments = doc.partition("\n\nArgs:\n")
    docs = dict(
        re.findall(r"^    (\w+): (.*(?:\n        .*)*)", arguments,
                   re.MULTILINE))
    fields = {}
    for key, arg in inspect.signature(function,
                                      eval_str=True).parameters.items():
        if key == "world":
            continue
        default = ... if arg.default is arg.empty else arg.default
        fields[key] = (arg.annotation,
                       Field(default, description=inspect.cleandoc(docs[key])))
    parameters = create_model(f"{name}_args", **fields).model_json_schema()
    parameters.setdefault("required", [])
    parameters["additionalProperties"] = False
    if name == "api_fetch":
        parameters = fetch_tool_parameters(parameters)
    return {
        "name": COMMANDS[name],
        "call": name,
        "description": description,
        "parameters": parameters,
        "endpoint": {
            "url": f"http://automationbench/{name}",
            "method": "POST"
        },
    }


def instruction(row, tools):
    system, user = row["prompt"]
    if (system["role"], user["role"]) != ("system", "user"):
        raise ValueError(f"Unexpected prompt for {row['info']['task_name']}")
    descriptions = "\n".join(f"- `api {tool['name']}` ({tool['call']}) "
                             f"{tool['description'].splitlines()[0]}"
                             for tool in tools)
    return f"""{system['content']}

## Tools

Use the api CLI. Run `api <command> --help` for its flags. For `api fetch`,
pass query parameters with `--params` and the request body with `--body`.
Quote each JSON value so the shell passes it as one argument.

{descriptions}

## Task

{user['content']}
"""


def task_toml(row):
    name = row["info"]["task_name"]
    upstream = (f"zapier/AutomationBench@{REVISION[:7]} {name} "
                f"(example {row['example_id']})")
    return f"""version = "1.0"

[metadata]
category = "{name.split('.')[0]}"
upstream = "{upstream}"

[verifier]
timeout_sec = 120.0

[agent]
timeout_sec = 1800.0

[environment]
build_timeout_sec = 300.0
cpus = 1
memory_mb = 2048
storage_mb = 4096
network_mode = "no-network"
"""


def workspace_yaml(epoch):
    deny = "{decision: deny, reason: use the api CLI for simulated services}"
    return f"""fakes:
  automationbench:
    fixture: fixtures/automationbench.json
    epoch: '{epoch}'
    state: /var/lib/mock-data/automationbench/automationbench.db
tools:
  file: tools.json
  dispatches: /var/lib/mock-data/automationbench/dispatches.jsonl
workspace:
  profiles:
    default:
      commands:
        curl: {deny}
        wget: {deny}
  clis:
    api:
      cli: api
      machine: in_process
      config: {{url: '${{AUTOMATIONBENCH_URL}}'}}
"""


def json_bytes(value, *, indent=None):
    return (json.dumps(value, indent=indent, ensure_ascii=False) +
            "\n").encode()


def task_files(slug, row, tools):
    info = row["info"]
    fixture = make_fixture(info)
    meta = json.loads(
        next(r["doc"] for r in fixture["doc"] if r["name"] == "meta"))
    service = {
        "name": "api",
        "description":
        "Search and call APIs, encode text and read the workspace clock.",
        "tools": tools,
    }
    return placed(
        {
            "instruction.md": instruction(row, tools).encode(),
            "task.toml": task_toml(row).encode(),
            "environment/mirage.yaml": workspace_yaml(meta["epoch"]).encode(),
            "environment/tools.json": json_bytes([service], indent=1),
            "environment/fixtures/automationbench.json": json_bytes(fixture),
            "tests/task.json": json_bytes(info),
            "tests/test.sh": TEST_SH.read_bytes(),
        }, "automationbench", slug)


def job_yaml(tasks):
    header = """environment:
  import_path: vfsbench_harbor:MirageEnvironment
verifier:
  import_path: vfsbench_harbor:MirageVerifier
tasks:
"""
    return header + "".join(
        f"  - path: datasets/automationbench/{slug}/harbor\n"
        for slug in sorted(tasks))


def main():
    parser = argparse.ArgumentParser(
        description="Build AutomationBench 1.5 from the vendored public tasks."
    )
    parser.add_argument("--check", action="store_true")
    parser.add_argument("tasks", nargs="*")
    args = parser.parse_args()
    tasks = rows()
    tools = [tool_schema(f) for f in API_TOOLS]
    if unknown := set(args.tasks) - tasks.keys():
        parser.error(f"Unknown task IDs {sorted(unknown)}")

    def emit(path, data):
        if args.check:
            if not path.is_file() or path.read_bytes() != data:
                raise ValueError(f"Missing or changed file {path}")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)

    for slug in args.tasks or tasks:
        root = HERE / slug
        generated = task_files(slug, tasks[slug], tools)
        for name, data in generated.items():
            emit(root / name, data)
        extras = [
            p for p in root.rglob("*")
            if p.is_file() and p.relative_to(root).as_posix() not in generated
        ]
        if extras:
            raise ValueError(f"Unexpected task files {extras}")
    if not args.tasks:
        folders = {p.parent.name for p in HERE.glob("*/harbor") if p.is_dir()}
        if folders != tasks.keys():
            raise ValueError(
                f"Unexpected task folders {sorted(folders ^ tasks.keys())}")
        emit(HERE / "harbor/job.yaml", job_yaml(tasks).encode())
    print(f"{len(args.tasks or tasks)} AutomationBench 1.5 tasks")


if __name__ == "__main__":
    main()
