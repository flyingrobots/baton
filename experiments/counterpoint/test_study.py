"""Offline contract and fault cases for the frozen proposal corpus."""

import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier

from journal import Crash, Grant, Hold, Journal, alternative, historical
from study import CORPUS, assess, decide, distance, execute, proposal


class Cases(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.base = CORPUS["task"]["base"].encode()
        self.edits = CORPUS["edits"]

    def test_matrix(self):
        for mode, counts in CORPUS["oracle"]["acceptanceCountsByWidth"].items():
            for width, expected in zip((1, 3, 5), counts, strict=True):
                observations = []
                for case in CORPUS["cases"]:
                    operation = self.root / f"{mode}-{width}-{case['id']}"
                    result = execute(operation, case, mode, width, 3, 0)
                    observations.append(result["accepted"])
                    self.assertEqual(
                        result["accepted"],
                        case["id"] not in {"drift", "reject", "correlated"}
                        and (
                            case["id"] != "override"
                            or (width == 5 and mode == "counterpoint")
                        )
                        and (
                            case["id"] not in {"fail-first", "cheapest-invalid"}
                            or (width > 1 and mode != "single")
                        ),
                    )
                    if case["id"] == "deduplicate":
                        self.assertEqual(result["attempts"], 1)
                self.assertEqual(sum(observations), expected)

    def test_rubric_and_budget(self):
        for label, content in self.edits.items():
            self.assertEqual(
                assess(self.base, content.encode())["valid"], label in "ACDE"
            )
        self.assertEqual(distance(self.base, self.edits["A"].encode()), 17)
        self.assertEqual(distance(self.base, self.edits["C"].encode()), 41)
        with self.assertRaises(Hold):
            proposal(self.root, "../outside", b"bad")
        with self.assertRaises(Hold):
            decide(self.root, self.base, "ACDEB", "counterpoint", 3, allowance=2)
        self.assertFalse(list(self.root.iterdir()))

    def prepare(self):
        evidence = decide(self.root, self.base, "CA", "counterpoint", 1)
        self.j = Journal.create(self.root, self.base, evidence)
        self.a = Grant(self.root.name, 1, "A", 1)
        self.c = Grant(self.root.name, 1, "C", 2)
        self.file = self.root / "guide.md"

    def test_replay_modes(self):
        self.prepare()
        prefix = self.j.read()
        self.assertEqual(historical(prefix), "A")
        self.assertEqual(alternative(prefix, "C")["choice"], "C")
        with self.assertRaises(Hold):
            alternative(prefix, "B")
        self.j.claim(self.a)
        self.assertEqual(self.j.read()[: len(prefix)], prefix)
        self.assertEqual(historical(prefix), "A")
        with self.assertRaises(Hold):
            historical(prefix[:-1])
        with self.assertRaises(Hold):
            historical([*prefix, prefix[0]])

    def test_refuse_corrupt_storage(self):
        self.prepare()
        (self.root / "journal.db").write_bytes(b"torn")
        with self.assertRaises(Hold):
            Journal(self.root).read()

    def test_concurrent_winners(self):
        self.prepare()
        gate = Barrier(2, timeout=5)

        def race(g):
            gate.wait()
            try:
                Journal(self.root).claim(g)
                return 1
            except Hold:
                return 0

        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sum(pool.map(race, [self.a, self.c])), 1)
        self.assertEqual(self.file.read_bytes(), self.base)

    def test_stale_and_unknown(self):
        self.prepare()
        self.j.claim(self.a)
        with self.assertRaises(Hold):
            self.j.apply(self.c)
        with self.assertRaises(Hold):
            self.j.release(self.a)
        with self.assertRaises(Hold):
            self.j.claim(self.c)
        self.assertEqual(self.j.recover(), "unknown")
        with self.assertRaises(Hold):
            self.j.claim(Grant(self.root.name, 2, "C", 2))
        self.j.release(self.a)
        with self.assertRaises(Hold):
            self.j.apply(self.a)
        fresh = Grant(self.root.name, 2, "C", 2)
        self.j.claim(fresh)
        self.j.apply(fresh)
        self.assertEqual(self.file.read_bytes(), self.edits["C"].encode())
        with self.assertRaises(Hold):
            self.j.claim(Grant(self.root.name, 2, "A", 3))

    def test_lost_settlement_and_second_crash(self):
        self.prepare()
        self.j.claim(self.a)
        with self.assertRaises(Crash):
            self.j.apply(self.a, crash=True)
        with self.assertRaises(Crash):
            Journal(self.root).recover(crash=True)
        self.assertEqual(Journal(self.root).recover(), "success")
        before = self.j.read()
        self.assertEqual(self.j.recover(), "success")
        self.assertEqual(self.j.read(), before)
        with self.assertRaises(Hold):
            self.j.claim(self.c)

    def test_matching_bytes_without_proof(self):
        self.prepare()
        self.j.claim(self.a)
        self.file.write_text(self.edits["A"], encoding="utf8")
        self.assertEqual(self.j.recover(), "unknown")
        with self.assertRaises(Hold):
            self.j.release(self.a)

    def test_changed_basis(self):
        self.prepare()
        self.j.claim(self.a)
        self.file.write_bytes(b"external")
        with self.assertRaises(Hold):
            self.j.apply(self.a)
        self.assertEqual(self.file.read_bytes(), b"external")

    def test_truncated_claim(self):
        import sqlite3

        self.prepare()
        self.j.claim(self.a)
        db = sqlite3.connect(self.j.path)
        with db:
            db.execute("DELETE FROM events WHERE n=2")
        db.close()
        with self.assertRaises(Hold):
            self.j.claim(self.c)

    def test_replacement_cannot_resume_writer(self):
        self.prepare()
        self.j.claim(self.a)
        with self.assertRaises(Hold):
            Journal(self.root).apply(self.a)

    def test_missing_patch(self):
        self.prepare()
        self.j.claim(self.a)
        (self.root / self.j.read()[-1]["data"]["candidate"]).unlink()
        with self.assertRaises(Hold):
            self.j.apply(self.a)
        self.assertEqual(self.file.read_bytes(), self.base)

    def test_before_claim_and_after_settlement(self):
        self.prepare()
        fresh = Journal(self.root)
        self.assertEqual(fresh.recover(), "selected")
        fresh.claim(self.a)
        fresh.apply(self.a)
        before = self.file.stat().st_ino
        self.assertEqual(Journal(self.root).recover(), "success")
        self.assertEqual(self.file.stat().st_ino, before)
        self.assertEqual(len([e for e in fresh.read() if e["kind"] == "success"]), 1)
