"""Choose a suite adapter without importing providers for unrelated suites."""

from collections.abc import Callable
from functools import partial


def suite_environment(suite: str, run_id: str) -> Callable:
    """Bind the trial ID for adapters that use a shared mock server."""
    if suite == "mcpatlas":
        from .mcpatlas import prepare
        return prepare
    if suite == "ultraterminals":
        from .ultraterminals import prepare
        return prepare
    if suite == "dataspace":
        from .dataspace import prepare
        return prepare
    if suite == "toolathlon":
        from .toolathlon import prepare
        return prepare
    if suite == "automationbench":
        from .automationbench import prepare
    elif suite == "claweval":
        from .claweval import prepare
    elif suite == "liveclawbench":
        from .liveclawbench import prepare
    elif suite == "enterpriseops":
        from .enterpriseops import prepare
    elif suite == "erpbench":
        from .erpbench import prepare
    elif suite == "complexmcp":
        from .complexmcp import prepare
    else:
        raise ValueError(f"No VFS-Bench trial adapter for dataset {suite!r}")
    return partial(prepare, run_id=run_id)


def installed_environment(name: str) -> Callable:
    from importlib.metadata import entry_points

    found = tuple(entry_points(group="vfsbench.environments", name=name))
    if len(found) != 1:
        raise ValueError(
            f"Expected one installed vfsbench.environments entry point named "
            f"{name!r}")
    return found[0].load()


def execution_status(task, config):
    """Describe whether the installed suite adapter has the task's service
    implementations."""
    if config.environment != "suite":
        installed_environment(config.environment)
        return "custom environment", config.environment
    suite = task.manifest["dataset"]
    if suite in {"liveclawbench", "claweval"}:
        from ._liveclaw_runtime import status
        return status(config, task._dataset, suite)
    if suite == "ultraterminals":
        if task.manifest.get("pool") == "knowledge_work":
            from ._ultraterminals_knowledge import (missing_tools,
                                                    spreadsheet_engine)
            engine = spreadsheet_engine(task.manifest, config)
            missing = missing_tools(task.manifest, engine)
            if missing:
                return "needs verifier", ", ".join(missing)
            return "available", "Mirage terminal and private file verifier"
        return "available", "Local business app client and replay verifier"
    if suite == "dataspace":
        return "available", "Local CSV verifier and Python data workbench"
    if suite == "automationbench":
        return "available", "Bundled AutomationBench mock and local rubric"
    if suite == "enterpriseops":
        if task.manifest["domain"] != "csm":
            import importlib.util
            import shutil
            if not shutil.which("docker") or not importlib.util.find_spec(
                    "pyarrow"):
                return "needs providers", "Docker and vfsbench[enterpriseops]"
            return "available", "Local simulators and SQL verifier"
        return "available", "ServiceNow CSM mock and SQL verifier"
    if suite == "erpbench":
        return "available", "Bundled ERPBench world and local rubric"
    if suite == "complexmcp":
        return "available", ""
    if suite == "mcpatlas":
        from .mcpatlas import requirements

        missing = requirements(task, config)
        return ("needs providers",
                ", ".join(missing)) if missing else ("available", "")
    if suite == "toolathlon":
        from .toolathlon import (COOKING, SUPPORTED, WOOCOMMERCE, bigquery,
                                 calendar_tasks, documents)

        if task.id in SUPPORTED:
            if task.id == "notion-personal-website":
                return "available", ("Docker (Mirage Notion and "
                                     "upstream Word MCP)")
            if task.id == "update-material-inventory":
                return "available", (
                    "WooCommerce (Docker WordPress and MySQL, Node MCP), "
                    "Google Sheets (Mirage mock, uv)")
            if task.id == "woocommerce-new-welcome":
                return "available", (
                    "WooCommerce (Docker WordPress and MySQL, Node MCP), "
                    "BigQuery (Docker), Mirage mail mock")
            if task.id == "apply-phd-email":
                return "available", ("Docker (private Mirage mail, email, "
                                     "memory and PDF MCP servers)")
            if task.id == "course-schedule":
                return "available", "Node (pinned memory MCP)"
            if task.id in bigquery.TASKS:
                return "available", "Docker (Google Cloud emulators)"
            if task.id in documents.MANIFESTS:
                return "available", "Docker (pinned document servers)"
            if task.id in WOOCOMMERCE:
                return "available", "Docker (WordPress and MySQL), Node MCP"
            if task.id in COOKING:
                return "available", "locked HowToCook npm service"
            if task.id in calendar_tasks.MANIFESTS:
                return "available", "Mirage Calendar and mail mocks"
            if task.id == "course-assistant":
                return "available", ("Mirage mail mock and locked npm "
                                     "dependencies")
            return "available", ""
        services = task.manifest["upstream_tools"]["needed_mcp_servers"]
        return "needs adapter", ", ".join(services)
    return "needs adapter", suite
