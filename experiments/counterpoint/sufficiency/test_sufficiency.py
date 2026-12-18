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

    def test_lone_surrogates_in_strings_are_rejected(self):
        import hashlib
        import json
        from pathlib import Path

        original = json.loads(Path(__file__).with_name("audit.json").read_bytes())["example"]
        for field in ("atom", "source"):
            wire, trust = json.loads(json.dumps(original))
            g = wire[1][0]
            if field == "atom":
                next(n for n in g["nodes"].values() if n["kind"] == "atom")["value"] = (
                    "a\ud800b"
                )
            else:
                old_occ = next(
                    k for k, n in g["nodes"].items() if n["kind"] == "occurrence"
                )
                new_source = "src\ud800x"
                new_occ = "occ:" + new_source
                node = g["nodes"].pop(old_occ)
                node["source"] = new_source
                g["nodes"][new_occ] = node
                for edge in g["edges"]:
                    if edge[0] == old_occ:
                        edge[0] = new_occ
            raw = json.dumps(wire, separators=(",", ":"), sort_keys=True, ensure_ascii=True).encode("ascii")
            trust["digest"] = hashlib.sha256(raw).hexdigest()
            self.assertEqual(verify(raw, trust)[0], "invalid")
