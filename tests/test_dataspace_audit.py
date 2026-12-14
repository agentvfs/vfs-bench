import io
import json
import unittest
from collections import Counter
from contextlib import redirect_stdout
from unittest.mock import patch

from scripts.datasets.dataspace.audit import main
from vfsbench import DataSpace


class DataSpaceAuditTests(unittest.TestCase):

    def test_local_controls_cover_the_release(self):
        output = io.StringIO()
        with patch("urllib.request.urlopen",
                   side_effect=AssertionError), redirect_stdout(output):
            main()
        rows = [json.loads(line) for line in output.getvalue().splitlines()]
        self.assertEqual(
            [r["id"] for r in rows],
            [task.id for task in DataSpace(local_files_only=True)])
        self.assertEqual(len(rows), 60)
        for row in rows:
            with self.subTest(task=row["id"]):
                self.assertEqual(row["reference"], 1)
                self.assertEqual(row["duplicate_row"], 0)
                self.assertEqual(row["missing_row"], 0)
        self.assertEqual(Counter(r["reordered_columns"] for r in rows), {
            1: 31,
            None: 29
        })
        # Record a limitation of the pinned upstream metric. All 30 genuine
        # value swaps still score one despite contradicting the headers.
        self.assertEqual(Counter(r["swapped_values"] for r in rows), {
            1: 30,
            None: 30
        })
        tasks = {r["id"]: r for r in rows}
        self.assertEqual(tasks["latest-rmb-new-loans"]["swapped_values"], 1)
        identical = tasks["shareholder-allocation-000423"]
        self.assertEqual(identical["reordered_columns"], 1)
        self.assertIsNone(identical["swapped_values"])

    def test_evaluator_failure_is_not_a_zero_score(self):
        with patch("scripts.datasets.dataspace.audit.references",
                   side_effect=FileNotFoundError):
            with self.assertRaises(FileNotFoundError):
                main()
