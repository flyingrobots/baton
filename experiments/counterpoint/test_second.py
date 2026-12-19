"""Second study contracts."""

import unittest

import test_study
from journal import Hold, Journal
from selection import generate, loss, select


class Selection(unittest.TestCase):
    def test_bounds(self):
        self.assertEqual(loss("route", [2, 1], "RRU"), 0)
        self.assertIsNone(loss("route", [2, 1], "LRRRU"))
        self.assertEqual(loss("pack", [6, 4], [[0, 1]]), 0)
        self.assertIsNone(loss("pack", [6, 6], [[0, 1]]))
        self.assertEqual(loss("jobs", [6, 4], [[0], [1]]), 1)
        self.assertIsNone(loss("jobs", [6, 4], [[1], [1]]))

    def test_match(self):
        cases = generate()
        self.assertEqual(len(cases), 36)
        for c in cases:
            self.assertEqual(len(set(map(str, c["items"]))), 5)
            for w in (1, 3, 5):
                self.assertEqual(
                    select(c, w, "adaptive")[0], select(c, w, "exhaustive")[0]
                )


class Restoration(unittest.TestCase):
    def test_no_release_after_dispatch(self):
        case = test_study.Cases()
        case.setUp()
        self.addCleanup(case.doCleanups)
        case.prepare()
        case.j.claim(case.a)
        case.j.dispatch(case.a)
        fresh = Journal(case.root)
        self.assertEqual(fresh.recover(), "unknown")
        with self.assertRaises(Hold):
            fresh.release(case.a)

    def test_writer_fenced_after_reconciliation(self):
        case = test_study.Cases()
        case.setUp()
        self.addCleanup(case.doCleanups)
        case.prepare()
        case.j.claim(case.a)
        replacement = Journal(case.root)
        self.assertEqual(replacement.recover(), "unknown")
        replacement.release(case.a)
        with self.assertRaises(Hold):
            case.j.dispatch(case.a)
        self.assertEqual(case.file.read_bytes(), case.base)
