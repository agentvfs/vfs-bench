import hashlib
import json
import shutil
import tempfile
import tomllib
import unittest
from importlib.util import find_spec
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

from scripts.datasets.audit import ROOT, V2, audit
from vfsbench import ComplexMCP
from vfsbench.harbor.export import export


class ReleaseAuditTests(unittest.TestCase):

    @unittest.skipUnless(find_spec("hatchling"), "needs the wheel builder")
    def test_wheel_includes_private_grader_and_simulator_sources(self):
        from hatchling.builders.wheel import WheelBuilder

        examples = {
            "dataspace": ["evaluate.py", "review.py"],
            "complexmcp": ["review.py"],
            "claweval": ["review.ts"],
            "liveclawbench": ["review.ts"],
            "enterpriseops/tools": ["sn-csm-server.json"],
        }
        with tempfile.TemporaryDirectory() as directory:
            wheel, = WheelBuilder(str(ROOT)).build(directory=directory)
            with ZipFile(wheel) as archive:
                base = "vfsbench/suites/vendor/automationbench/graders/"
                pins = json.loads(archive.read(base + "manifest.json"))
                for prefix in ("runtime", "reference"):
                    root = base if prefix == "runtime" else base + "reference/"
                    for name, expected in pins[prefix].items():
                        digest = hashlib.sha256(archive.read(root + name))
                        self.assertEqual(digest.hexdigest(), expected, name)
                for folder, files in examples.items():
                    for name in files:
                        member = f"vfsbench/suites/vendor/{folder}/{name}"
                        self.assertIn(member, archive.namelist())

    def test_checkout_audit_never_downloads(self):
        with patch("urllib.request.urlopen", side_effect=AssertionError):
            for index in sorted((ROOT / "datasets").glob("*/index.jsonl")):
                with self.subTest(suite=index.parent.name):
                    expected = [
                        json.loads(r)["id"]
                        for r in index.read_text().splitlines()
                    ]
                    actual = [r["id"] for r in audit(index.parent)]
                    self.assertEqual(actual, expected)

    def test_complexmcp_exports_preserve_harbor_limits(self):
        with tempfile.TemporaryDirectory() as directory:
            suite = ComplexMCP(local_files_only=True)
            job = export(suite, Path(directory) / "job")
            for task in suite:
                source = V2 / "complexmcp" / task.id / "harbor/task.toml"
                output = job.parent / "tasks" / task.id / "task.toml"
                expected = tomllib.loads(source.read_text())
                actual = tomllib.loads(output.read_text())
                for section in ("agent", "verifier"):
                    self.assertEqual(actual[section]["timeout_sec"],
                                     expected[section]["timeout_sec"], task.id)

    def test_drift_identifies_task_or_orphan(self):
        suite = ComplexMCP(local_files_only=True)
        task = suite[0]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory) / "complexmcp"
            path = root / task.metadata["manifest"]
            path.parent.mkdir(parents=True)
            (root / "index.jsonl").write_text(json.dumps(task.metadata))
            (root / "assets/sha256").mkdir(parents=True)
            manifest = task.manifest
            for asset in manifest["assets"]:
                shutil.copyfile(suite.root / asset["path"],
                                root / asset["path"])
            path.write_text(json.dumps(manifest))
            self.assertEqual(len(list(audit(root))), 1)
            path.write_text(json.dumps(dict(manifest, verifier_timeout_sec=1)))
            with self.assertRaisesRegex(ValueError,
                                        task.id + ".*verifier_timeout"):
                list(audit(root))
            path.write_text(json.dumps(manifest))
            (root / "assets/sha256/stale").touch()
            with self.assertRaisesRegex(ValueError, "Orphan.*stale"):
                list(audit(root))
