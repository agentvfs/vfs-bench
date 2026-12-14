import json
import shlex
import unittest

from scripts.datasets.erpbench.audit import SUBMIT, submissions
from scripts.datasets.ultraterminals.audit import audit as audit_writes
from vfsbench import ERPBench, UltraTerminals


class ControlTests(unittest.IsolatedAsyncioTestCase):

    def test_erp_controls_change_one_required_field_only(self):
        for task in ERPBench(local_files_only=True):
            with self.subTest(task=task.id):
                reference = task.file("solution/solve.sh").read_text()
                prefix, tail = reference.split(SUBMIT)
                expected = json.loads(shlex.split(
                    tail.splitlines()[0])[0])["answers"]
                differences = {}
                for name, script, submitted in submissions(task):
                    self.assertTrue(script.startswith(prefix + SUBMIT))
                    self.assertEqual(submitted.keys(), expected.keys())
                    differences[name] = {
                        k
                        for k in expected if submitted[k] != expected[k]
                    }
                self.assertEqual(
                    differences, {
                        "reference": set(),
                        "wrong_status": {"decision_status"},
                        "wrong_record": {"primary_record"},
                    })

    async def test_reversing_a_protected_write_still_fails(self):
        suite = UltraTerminals(local_files_only=True)
        row = await audit_writes(suite["autom-commission-reconciliation-001"])
        self.assertEqual(row["reference"], 1)
        self.assertEqual(row["missing_write"], 0)
        self.assertEqual(row["restored_write"], 0)
        self.assertEqual(row["restored_write_reason"],
                         "protected field or record write")
