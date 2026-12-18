"""Tests for empty completions and stopping claims."""

import unittest

from stopping import decide
from verifier import verify


class Controls(unittest.TestCase):
    def test_tie(self):
        self.assertEqual(decide("AB", [0], False, None), ("established", "A"))
        self.assertEqual(decide("AB", [0], True, None), ("underdetermined", None))
        self.assertEqual(decide("AB", [None, None], True, None), ("established", None))

    def test_malformed(self):
        self.assertEqual(verify(b"{}", {})[0], "invalid")
        self.assertEqual(decide("AA", [0], False, None)[0], "invalid")
        self.assertEqual(decide("AB", [0], False, None, 1)[0], "invalid")

    def test_even_sealed_graph_must_be_typed(self):
        import hashlib
        import json
        from pathlib import Path

        from producer import encode

        original = json.loads(Path(__file__).with_name("audit.json").read_bytes())["example"]
        for change in ("atom", "edge", "order", "shared"):
            data = json.loads(json.dumps(original))
            wire, trust = data
            g = wire[1][0]
            if change == "atom":
                next(n for n in g["nodes"].values() if n["kind"] == "atom")["value"] = (
                    True
                )
            elif change == "order":
                next(
                    n
                    for item in wire[1]
                    for n in item["nodes"].values()
                    if n.get("predicate") == "order"
                )["value"] = "CBA"
            elif change == "shared":
                wire[1].append(g)
            else:
                g["edges"][1][3]["role"] = "option"
            raw = encode(wire)
            trust["digest"] = hashlib.sha256(raw).hexdigest()
            self.assertEqual(verify(raw, trust)[0], "invalid")
