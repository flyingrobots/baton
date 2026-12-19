"""Independent fixture authority. No producer or verifier imports."""

import hashlib
import json
import time
from pathlib import Path

F = json.loads(Path(__file__).with_name("fixtures.json").read_bytes())
Q = F["queries"]
AUTHORITY_ID = "fixture/study3/1"
CUT_2 = frozenset(
    ("winner", "counterfactual", "then", "authorized", "complete", "independent")
)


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


def request_context(q, tick=None, who="Alice", n=0):
    return [
        q,
        who,
        "global" if who == "Bob" else "local",
        tick or Q[q][0],
        F["basis"],
        1,
        n,
    ]


def _scoped_rows(rows):
    scoped = []
    for op, lane, parent, t, k, v in rows:
        if k == "order" and v == "ABCD":
            scoped.append((op, lane, parent, "Alice", t, k, "ABC"))
        scope = "Bob" if k == "D" or (k == "order" and v == "ABCD") else "*"
        scoped.append((op, lane, parent, scope, t, k, v))
    return scoped


def pin_binding(rows, catalog, ctx, hide="", access="allow"):
    """Independently derive the authorized slice and pinned digest for ctx."""
    if access != "allow":
        return {
            "authority": AUTHORITY_ID,
            "access": "deny",
            "context": ctx,
            "digest": None,
        }
    q, actor, _, t, _, _, count = ctx
    keys = set(Q[q][1]) | {f"link{i}" for i in range(count)}
    if actor == "Bob" and q in ("winner", "counterfactual"):
        keys.add("D")
    keys.discard(hide)
    cap = 2 if q in CUT_2 else 4
    facts = []
    for op, lane, parent, scope, when, pred, val in _scoped_rows(rows):
        if (op, lane, parent) != ("op", "main", "base") or scope not in ("*", actor):
            continue
        if pred in keys and when <= min(cap, t):
            facts.append(catalog[op, lane, parent, when, pred, val])
    return {
        "authority": AUTHORITY_ID,
        "access": "allow",
        "context": ctx,
        "digest": hashlib.sha256(encode([ctx, facts])).hexdigest(),
    }


def _change(events, k, v, t=1):
    return [r for r in events if r[1] != k] + [[t, k, v]]


def audit_specs():
    """Shared deterministic probe schedule (inputs and expected verdicts)."""
    base = F["events"]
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

    def expected(value):
        return ["underdetermined", None] if value == "?" else ["established", value]

    specs = []

    def add(q, name, events, want, tick=None, hide="", who="Alice", attack=""):
        specs.append(
            {
                "q": q,
                "name": name,
                "events": events,
                "want": want,
                "tick": tick,
                "hide": hide,
                "who": who,
                "attack": attack,
            }
        )

    for q, (tick, deps, answer, mutated, t2, later) in Q.items():
        add(q, "baseline", base, expected(answer))
        add(q, "frontier", base, expected(later), t2)
        add(q, "mutation", _change(base, *changes[q]), expected(mutated))
        full = base
        for key in deps:
            if not any(r[1] == key and r[0] <= tick for r in full):
                full = _change(full, key, next(r[2] for r in base if r[1] == key))
        first = deps[0]
        add(q, "conflict", full + [[1, first, opposite[first]]], ["inconsistent", None])
        for k in deps:
            add(q, "omit/" + k, [r for r in full if r[1] != k], expected("?"))
            add(q, "cut/" + k, full, ["invalid", None], attack="cut")
        add(q, "restricted", full, expected("?"), hide=first)
        for a in ("evaluate", "use", "forge"):
            add(q, a, full, ["invalid" if a == "forge" else "denied", None], attack=a)
    add("authorized", "late grant", _change(base, "grant", "C", 3), expected("?"))
    add("authorized", "wrong basis", _change(base, "basis", "other"), expected(False))
    add("effect", "restored", base + [[2, "bytes", "original"]], expected("?"))
    add("effect", "negative", _change(base, "settlement", "none"), expected(False))
    # Cross-request substitution probe: valid `now` witness supplied for `authorized`.
    add("authorized", "substitute/now", base, ["invalid", None], attack="substitute")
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
    return specs


def pin_audit(catalog):
    """Independently pin per-request context and trust binding for every audit probe.

    Reuses the exact same pinned authority binding for an original `full` slice
    and every `cut/<k>` or `forge` attack derived from it.
    """
    pinned = []
    cache = {}
    for spec in audit_specs():
        q = spec["q"]
        ctx = request_context(q, spec["tick"], spec["who"])
        attack = spec["attack"]
        rows = history(spec["events"])
        start = time.perf_counter_ns()
        if attack in ("evaluate", "use"):
            binding = pin_binding(rows, catalog, ctx, spec["hide"], access="deny")
        else:
            cache_key = (
                tuple(ctx),
                spec["hide"],
                tuple(tuple(r) for r in rows),
            )
            binding = cache.get(cache_key)
            if binding is None:
                binding = pin_binding(rows, catalog, ctx, spec["hide"], access="allow")
                cache[cache_key] = binding
        elapsed_ms = (time.perf_counter_ns() - start) // 1000000
        pinned.append([ctx, binding, elapsed_ms])
    return pinned
