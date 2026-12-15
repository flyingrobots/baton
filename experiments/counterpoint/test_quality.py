"""Checks for independent grading of unexecuted alternatives."""

import unittest

from quality import best, grade, score
from study import CORPUS


class Quality(unittest.TestCase):
    def test_labels(self):
        self.assertEqual([score(CORPUS["edits"][c]) for c in "ACDE"], [2, 1, 0, 2])

    def test_constraints(self):
        cases = {c["id"]: c for c in CORPUS["cases"]}
        self.assertEqual(best(cases["override"], 3), [])
        self.assertEqual(best(cases["override"], 5), ["C"])
        self.assertEqual(best(cases["drift"], 5), [])
        self.assertEqual(best(cases["inferior"], 5), ["A", "E"])
        self.assertEqual(best(cases["deduplicate"], 5), ["A"])

    def test_skipped(self):
        self.assertEqual(
            grade(
                [[], ["C"], ["A", "E"], ["E"]],
                [[None, False], [None, False], ["E", True], ["C", True]],
            ),
            [None, 0, 1, 0],
        )
