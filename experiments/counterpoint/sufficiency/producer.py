"""Untrusted producer. No verifier or authority-signing imports."""

import time

from authority import CUT_2, F, Q, audit_specs, encode, history, request_context


def context(q, tick=None, who="Alice", n=0):
    return request_context(q, tick=tick, who=who, n=n)


def expand_records(rows):
    """Expand raw fixture source rows into scoped source records without materializing graphs."""
    records = []
    for op, lane, parent, t, k, v in rows:
        if k == "order" and v == "ABCD":
            records.append((op, lane, parent, "Alice", t, k, "ABC"))
        scope = "Bob" if k == "D" or (k == "order" and v == "ABCD") else "*"
        records.append((op, lane, parent, scope, t, k, v))
    return records


def discover_records(records, ctx, hide=""):
    """Linearly scan raw source records and select only evidence required for ctx."""
    q, who, _, tick, _, _, n = ctx
    names = set(Q[q][1])
    if who == "Bob" and q in ("winner", "counterfactual"):
        names.add("D")
    if q in CUT_2:
        tick = min(tick, 2)
    selected = []
    for record in records:
        op, lane, _, scope, t, k, _ = record
        if op != "op" or lane != "main" or scope not in ("*", who):
            continue
        if t <= tick and k != hide and (k in names or (n and k.startswith("link"))):
            selected.append(record)
    return selected


def materialize_selected(selected, catalog):
    """Materialize typed WARP graphs only for the selected source records."""
    return [
        catalog[op, lane, parent, t, k, v]
        for op, lane, parent, _, t, k, v in selected
    ]


def direct_records(records, ctx):
    """Full-store baseline over raw source records (unmutated timing cells)."""
    q, _, _, t, _, _, n = ctx
    data = {}
    for op, lane, _, scope, when, key, value in records:
        if op == "op" and lane == "main" and scope in ("*", "Alice"):
            if when <= t:
                data[key] = value
    if not all(data.get(f"link{i}") is True for i in range(n)):
        return "?"
    if any(k not in data for k in Q[q][1]):
        return "?"
    if q in ("winner", "counterfactual"):
        return sorted(
            data["order"], key=lambda k: data[k], reverse=q == "counterfactual"
        )[0]
    if q == "authorized":
        return (
            data["grant"] == data["dispatch"] == "C"
            and data["active"]
            and data["basis"] == F["basis"]
        )
    if q == "complete":
        return data["evaluated"] + "C" == data["order"] and data["evaluatedC"]
    if q == "defeat":
        return all(data["Cbound"] < data[k] for k in data["evaluated"])
    if q == "effect":
        return data["settlement"] == data["dispatch"]
    if q == "independent":
        return len({data["reader1"], data["reader2"]}) == 2
    return data["review"] == "adverse" and data["reviewTime"] <= 2


def expected(value):
    return ["underdetermined", None] if value == "?" else ["established", value]


def probe_witnesses(catalog=None, collect=None):
    """Produce only untrusted witness wires for the audit probe schedule."""
    tests = []
    for spec in audit_specs():
        rows = history(spec["events"])
        if collect is not None:
            collect.update(tuple(r) for r in rows)
            continue
        q = spec["q"]
        name = spec["name"]
        attack = spec["attack"]
        if attack == "evaluate":
            tests.append([q, name, {}, spec["want"], 0])
            continue
        start = time.perf_counter_ns()
        records = expand_records(rows)
        if attack == "substitute":
            # Adversarial producer returns a valid `now` witness for an `authorized` request.
            now_ctx = context("now")
            selected = discover_records(records, now_ctx)
            wire = [now_ctx, materialize_selected(selected, catalog)]
        else:
            c = context(q, spec["tick"], spec["who"])
            selected = discover_records(records, c, spec["hide"])
            if attack == "cut":
                drop = name.split("/")[-1]
                selected = [rec for rec in selected if rec[5] != drop]
            graphs = materialize_selected(selected, catalog)
            if attack == "forge":
                graphs = [*graphs, graphs[0]]
            wire = [c, graphs]
        encode(wire)
        tests.append(
            [q, name, wire, spec["want"], (time.perf_counter_ns() - start) // 1000000]
        )
    return tests


# Backwards-compatible alias for catalog.py row collection.
probes = probe_witnesses
