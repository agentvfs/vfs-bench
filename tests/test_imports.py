"""Check the Python dependency graph without loading optional providers."""

import ast
import subprocess
import sys
import unittest
from graphlib import CycleError, TopologicalSorter
from importlib.util import resolve_name
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def imports(path, package, modules):
    # Walk the whole tree so TYPE_CHECKING guards and local imports count.
    for node in ast.walk(ast.parse(path.read_bytes(), filename=str(path))):
        if isinstance(node, ast.Import):
            yield from (alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom):
            name = "." * node.level + (node.module or "")
            base = resolve_name(name, package)
            for alias in node.names:
                # "from . import child" names a module, while a symbol
                # imported from a package belongs to its __init__.py.
                child = f"{base}.{alias.name}"
                yield child if child in modules else base


class ImportTests(unittest.TestCase):

    def test_catalog_access_keeps_mirage_and_adapters_unloaded(self):
        # Other tests may already have loaded the providers in this process.
        script = """
import sys
from vfsbench import AutomationBench

AutomationBench(local_files_only=True)[0].metadata
for name in sys.modules:
    if name == "mirage" or name.startswith("vfsbench.suites."):
        print(name)
"""
        loaded = subprocess.check_output([sys.executable, "-c", script],
                                         cwd=ROOT,
                                         text=True)
        self.assertEqual(loaded, "")

    def test_package_has_no_circular_imports(self):
        modules = {}
        for path in sorted((ROOT / "vfsbench").rglob("*.py")):
            parts = path.relative_to(ROOT).with_suffix("").parts
            if "vendor" not in parts:
                modules[".".join(parts).removesuffix(".__init__")] = path

        graph = TopologicalSorter()
        for name, path in modules.items():
            package = ".".join(path.parent.relative_to(ROOT).parts)
            for dependency in imports(path, package, modules):
                if dependency in modules:
                    graph.add(name, dependency)
        try:
            graph.prepare()
        except CycleError as error:
            cycle = " -> ".join(reversed(error.args[1]))
            self.fail(f"Circular import: {cycle}")
