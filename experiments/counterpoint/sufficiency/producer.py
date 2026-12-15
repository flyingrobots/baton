"""Fixture authority and untrusted producer. No verifier imports."""

import hashlib
import json
import time
from pathlib import Path

F = json.loads(Path(__file__).with_name("fixtures.json").read_bytes())
Q = F["queries"]


def encode(x):
    return json.dumps(x, sort_keys=True, separators=(",", ":")).encode()


def history(events=None, kind="", n=0):
    store = [
        ["op", "main", "base", *r] for r in (F["events"] if events is None else events)
    ]
    location = {
        "disjoint": ["other", "main", "alien"],
        "strand": ["op", "sibling", "other"],
        "semantic": ["op", "main", "base"],
        "divergence": ["op", "fork", "base"],
        "relevant": ["op", "main", "base"],
    }
    for i in range(n):
        store.append(
            [
                *location[kind],
                1,
                ("link" if kind == "relevant" else "note") + str(i),
                True,
            ]
        )
    return store


def context(q, tick=None, who="Alice", n=0):
    return [
        q,
        who,
        "global" if who == "Bob" else "local",
        tick or Q[q][0],
        F["basis"],
        1,
        n,
    ]


def materialize(rows, catalog):
    store = []
    for op, lane, parent, t, k, v in rows:
        if k == "order" and v == "ABCD":
            store.append(
                (op, lane, parent, "Alice", catalog[op, lane, parent, t, k, "ABC"])
            )
        scope = "Bob" if k == "D" or (k == "order" and v == "ABCD") else "*"
        store.append((op, lane, parent, scope, catalog[op, lane, parent, t, k, v]))
    return store


def read(graph):
    nodes = graph["nodes"]
    links = {e[0]: e[1] for e in graph["edges"]}
    source = next(k for k, v in nodes.items() if v["kind"] == "occurrence")
    root = links[source]
    atom = nodes[links[root]]
    return nodes[root]["tick"], atom["predicate"], atom["value"]


def discover(store, ctx, hide=""):
    q, who, _, tick, _, _, n = ctx
    names = set(Q[q][1])
    if who == "Bob" and q in ("winner", "counterfactual"):
        names.add("D")
    if q in (
        "winner",
        "counterfactual",
        "then",
        "authorized",
        "complete",
        "independent",
    ):
        tick = min(tick, 2)
    found = []
    for op, lane, parent, scope, graph in store:
        if op != "op" or lane != "main" or scope not in ("*", who):
            continue
        t, k, _ = read(graph)
        if t <= tick and k != hide and (k in names or (n and k.startswith("link"))):
            found.append(graph)
    return found


def seal(store, ctx, hide=""):
    q, actor, _, t, _, _, count = ctx
    keys = set(Q[q][1]) | {f"link{i}" for i in range(count)}
    if actor == "Bob" and q in ("winner", "counterfactual"):
        keys.add("D")
    keys.discard(hide)
    cap = 4 if q in ("now", "effect", "defeat") else 2
    facts = []
    for op, lane, parent, scope, g in store:
        if (op, lane, parent) != ("op", "main", "base") or scope not in ("*", actor):
            continue
        terms = {x["kind"]: x for x in g["nodes"].values()}
        if terms["atom"]["predicate"] in keys and terms["scope"]["tick"] <= min(cap, t):
            facts.append(g)
    return {
        "access": "allow",
        "context": ctx,
        "digest": hashlib.sha256(encode([ctx, facts])).hexdigest(),
    }


def direct(store, ctx):
    # Full-store baseline for the unmutated timing cells only.
    q, _, _, t, _, _, n = ctx
    data = {}
    for op, lane, _, scope, g in store:
        if op == "op" and lane == "main" and scope in ("*", "Alice"):
            when, key, value = read(g)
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


def probes(catalog=None, collect=None):
    tests = []

    def add(q, name, events, want, tick=None, hide="", who="Alice", attack=""):
        if collect is not None:
            collect.update(tuple(r) for r in history(events))
            return
        store = materialize(history(events), catalog)
        c = context(q, tick, who)
        if attack == "evaluate":
            tests.append([q, name, {}, {"access": "deny"}, ["denied", None], 0])
            return
        start = time.perf_counter_ns()
        trust = seal(store, c, hide)
        rows = discover(store, c, hide)
        if attack == "use":
            trust["access"] = "deny"
        if attack == "cut":
            rows = [r for r in rows if read(r)[1] != name.split("/")[-1]]
        if attack == "forge":
            rows = [*rows, rows[0]]
        wire = [c, rows]
        encode([wire, trust])
        tests.append(
            [q, name, wire, trust, want, (time.perf_counter_ns() - start) // 1000000]
        )

    base = F["events"]

    def change(events, k, v, t=1):
        return [r for r in events if r[1] != k] + [[t, k, v]]

    changes = {
        "winner": ("C", 4),
        "counterfactual": ("C", 4),
        "complete": ("evaluatedC", False),
        "defeat": ("Cbound", 2),
        "authorized": ("active", False),
        "effect": ("settlement", "C"),
        "then": ("review", "clear"),
        "now": ("review", "clear"),
        "independent": ("reader2", "root1"),
    }
    opposite = {
        "A": 4,
        "evaluated": "A",
        "grant": "B",
        "dispatch": "B",
        "review": "clear",
        "reader1": "root3",
    }
    for q, (tick, deps, answer, mutated, t2, later) in Q.items():
        add(q, "baseline", base, expected(answer))
        add(q, "frontier", base, expected(later), t2)
        add(q, "mutation", change(base, *changes[q]), expected(mutated))
        full = base
        for key in deps:
            if not any(r[1] == key and r[0] <= tick for r in full):
                full = change(full, key, next(r[2] for r in base if r[1] == key))
        first = deps[0]
        add(q, "conflict", full + [[1, first, opposite[first]]], ["inconsistent", None])
        for k in deps:
            add(q, "omit/" + k, [r for r in full if r[1] != k], expected("?"))
            add(q, "cut/" + k, full, ["invalid", None], attack="cut")
        add(q, "restricted", full, expected("?"), hide=first)
        for a in ("evaluate", "use", "forge"):
            add(q, a, full, ["invalid" if a == "forge" else "denied", None], attack=a)
    add("authorized", "late grant", change(base, "grant", "C", 3), expected("?"))
    add("authorized", "wrong basis", change(base, "basis", "other"), expected(False))
    add("effect", "restored", base + [[2, "bytes", "original"]], expected("?"))
    add("effect", "negative", change(base, "settlement", "none"), expected(False))
    # Keep visible receipt ordering identical across twins.
    extended = [[t, k, "ABCD" if k == "order" else v] for t, k, v in base] + [
        [2, "D", 0]
    ]
    for name, events in [("plain", base), ("hidden", extended)]:
        add("winner", name, events, expected("C"))
        add("winner", name + "-gap", events, expected("?"), hide="B")
        add(
            "winner",
            name + "-bob",
            events,
            expected("C" if name == "plain" else "D"),
            who="Bob",
        )
        add(
            "then",
            name + "-review",
            events if name == "hidden" else [r for r in events if r[1] != "review"],
            expected("?"),
        )
    add("winner", "global", base, ["denied", None], attack="evaluate")
    return tests
