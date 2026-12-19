"""Tests for empty completions, stopping claims, scan-before-materialize, and fixture authority."""

import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from authority import AUTHORITY_ID, audit_specs, history, pin_audit, pin_binding, request_context
from producer import (
    Q,
    direct_records,
    discover_records,
    encode,
    expand_records,
    materialize_selected,
    probe_witnesses,
)
from stopping import decide
from verifier import verify


def _make_graph(row):
    """Build a schema-valid typed claim graph for a source row (op, lane, parent, t, k, v)."""
    key = hashlib.sha256(encode(list(row))).hexdigest()[:24]
    _, _, _, tick, pred, val = row
    occ = f"occ:{key}"
    root = f"scope:{key}/0"
    leaf = f"atom:{key}/1"
    return {
        "nodes": {
            occ: {"kind": "occurrence", "source": key, "type": "baton.claims@1.ClaimOccurrence"},
            root: {"kind": "scope", "tick": tick, "type": "baton.claims@1.Scope"},
            leaf: {"kind": "atom", "predicate": pred, "type": "baton.claims@1.Atom", "value": val},
        },
        "edges": [
            [occ, root, "anchors", {"type": "baton.claims@1.Anchor"}],
            [root, leaf, "claim_child", {"role": "body", "type": "baton.claims@1.Body"}],
        ],
    }


class _SyntheticCatalog(dict):
    """Lazy deterministic catalog of schema-valid claim graphs for tests."""

    def __missing__(self, key):
        graph = _make_graph(key)
        self[key] = graph
        return graph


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

    def test_scan_before_materialize_skips_irrelevant_padding_in_catalog(self):
        class SpyCatalog:
            def __init__(self):
                self.accessed = []

            def __getitem__(self, key):
                _, _, _, _, pred, _ = key
                if pred.startswith("note"):
                    raise AssertionError(f"irrelevant padding row was materialized: {key}")
                self.accessed.append(key)
                return _make_graph(key)

        rows = history(None, "semantic", 50)
        records = expand_records(rows)
        ctx = request_context("winner")
        selected = discover_records(records, ctx)
        self.assertEqual(direct_records(records, ctx), "C")
        spy = SpyCatalog()
        graphs = materialize_selected(selected, spy)
        self.assertEqual(len(graphs), len(selected))
        self.assertTrue(all(not k[4].startswith("note") for k in spy.accessed))

    def test_cross_request_substitution_is_rejected(self):
        catalog = _SyntheticCatalog()
        rows = history()
        records = expand_records(rows)

        now_ctx = request_context("now")
        now_raw = encode([now_ctx, materialize_selected(discover_records(records, now_ctx), catalog)])
        now_trust = pin_binding(rows, catalog, now_ctx)

        auth_ctx = request_context("authorized")
        auth_trust = pin_binding(rows, catalog, auth_ctx)

        # Valid for its own request.
        self.assertEqual(
            verify(now_raw, now_trust, expected_context=now_ctx, expected_authority=AUTHORITY_ID),
            ("established", True),
        )
        # Rejected when `now` witness is supplied against `authorized` trust.
        self.assertEqual(
            verify(now_raw, auth_trust, expected_context=auth_ctx, expected_authority=AUTHORITY_ID),
            ("invalid", None),
        )
        # Rejected even when BOTH `now` witness AND `now` trust are substituted for `authorized`.
        self.assertEqual(
            verify(now_raw, now_trust, expected_context=auth_ctx, expected_authority=AUTHORITY_ID),
            ("invalid", None),
        )
        # Rejected when authority identifier does not match.
        forged_authority = {**now_trust, "authority": "producer/self-signed"}
        self.assertEqual(
            verify(now_raw, forged_authority, expected_context=now_ctx, expected_authority=AUTHORITY_ID),
            ("invalid", None),
        )

    def test_audit_schedule_uses_independent_authority_and_reuses_cut_binding(self):
        catalog = _SyntheticCatalog()
        specs = audit_specs()
        pinned = pin_audit(catalog)
        wires = probe_witnesses(catalog)
        self.assertEqual(len(specs), len(pinned))
        self.assertEqual(len(specs), len(wires))

        # Every `cut/<k>` and `forge` probe for a query shares the exact authority binding.
        by_query = {}
        seen = {}
        for spec, (expected_ctx, binding, _), (q, name, wire, want, _) in zip(
            specs, pinned, wires, strict=True
        ):
            self.assertEqual(spec["q"], q)
            self.assertEqual(spec["name"], name)
            verdict = list(
                verify(
                    encode(wire),
                    binding,
                    expected_context=expected_ctx,
                    expected_authority=AUTHORITY_ID,
                )
            )
            self.assertEqual(verdict, want, (q, name, verdict, want))
            seen[q, name] = encode([wire, binding, verdict])
            if name.startswith("cut/") or name == "forge":
                by_query.setdefault(q, set()).add(binding["digest"])
        for q, digests in by_query.items():
            self.assertEqual(len(digests), 1, f"{q} cut/forge probes did not share one pinned authority digest")
        for q, keys in Q.items():
            self.assertEqual(seen[q, "restricted"], seen[q, "omit/" + keys[1][0]], q)
        for q, tail in [("winner", ""), ("winner", "-gap"), ("then", "-review")]:
            self.assertEqual(seen[q, "plain" + tail], seen[q, "hidden" + tail], tail)

    def test_worker_separates_authority_producer_consumer_and_accounts_setup(self):
        worker_script = Path(__file__).with_name("worker.py")
        all_rows = set()
        for row in history(None, "semantic", 5):
            all_rows.add(tuple(row))
        for q in Q:
            for row in history(None, "relevant", 0):
                all_rows.add(tuple(row))
        with (
            tempfile.TemporaryDirectory() as auth_dir,
            tempfile.TemporaryDirectory() as prod_dir,
            tempfile.TemporaryDirectory() as ver_dir,
        ):
            catalog_lines = "\n".join(
                json.dumps([list(r), _make_graph(r)], separators=(",", ":"))
                for r in sorted(all_rows)
            ) + "\n"
            Path(auth_dir, "catalog").write_text(catalog_lines)
            Path(prod_dir, "catalog").write_text(catalog_lines)

            def run_worker(tmp, *args):
                proc = subprocess.run(
                    [sys.executable, str(worker_script), "worker", "s3", *args],
                    env={**os.environ, "TMPDIR": tmp},
                    capture_output=True,
                    text=True,
                    check=True,
                )
                return json.loads(proc.stdout)

            auth_rows, auth_setup, _ = run_worker(auth_dir, "authorize", "semantic", "5")
            prod_rows, prod_setup, _ = run_worker(prod_dir, "produce", "semantic", "5")

            # Producer never emits `.trust` files; authority emits `.trust` files only.
            self.assertEqual(list(Path(prod_dir).glob("*.trust")), [])
            self.assertEqual(len(list(Path(auth_dir).glob("*.trust"))), len(Q))
            self.assertEqual(auth_setup["design"], "prebuilt-native-catalog")
            self.assertEqual(prod_setup["design"], "prebuilt-native-catalog")
            self.assertGreater(prod_setup["catalog_bytes"], 0)
            self.assertEqual(len(auth_rows), len(Q) * 2)
            self.assertEqual(len(prod_rows), len(Q) * 2)

            # Copy witnesses from producer and trust anchors independently from authority.
            for q in Q:
                shutil.copyfile(Path(prod_dir, q), Path(ver_dir, q))
                shutil.copyfile(Path(auth_dir, q + ".trust"), Path(ver_dir, q + ".trust"))
            outcomes, _ = run_worker(ver_dir, "consume")
            for q, _, verdict, _ in outcomes:
                want = ["underdetermined", None] if Q[q][2] == "?" else ["established", Q[q][2]]
                self.assertEqual(verdict, want, q)

            # Concrete substitution attack: overwrite authorized + authorized.trust with now + now.trust.
            shutil.copyfile(Path(prod_dir, "now"), Path(ver_dir, "authorized"))
            shutil.copyfile(Path(auth_dir, "now.trust"), Path(ver_dir, "authorized.trust"))
            attacked_outcomes, _ = run_worker(ver_dir, "consume")
            auth_verdicts = [v for q, _, v, _ in attacked_outcomes if q == "authorized"]
            self.assertEqual(auth_verdicts, [["invalid", None], ["invalid", None]])
