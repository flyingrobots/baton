"""Consumer. No producer, fixture store or strategy imports."""

import hashlib
import json

NEEDS = {
    "winner": "rule order",
    "counterfactual": "alternate order",
    "complete": "evaluated evaluatedC order",
    "defeat": "A B rule evaluated order Cbound",
    "authorized": "grant active basis dispatch",
    "effect": "dispatch settlement",
    "then": "review reviewTime",
    "now": "review reviewTime",
    "independent": "reader1 reader2",
}
CUT = {
    "then": 2,
    "authorized": 2,
    "winner": 2,
    "counterfactual": 2,
    "complete": 2,
    "independent": 2,
}


def answer(f, q):
    if q in ("winner", "counterfactual"):
        fn = min if q == "winner" else max
        return fn(f["order"], key=f.get)
    if q == "complete":
        return set(f["evaluated"] + ("C" if f["evaluatedC"] else "")) == set(f["order"])
    if q == "defeat":
        return f["Cbound"] < min(f["A"], f["B"])
    if q == "authorized":
        return (
            f["grant"] == f["dispatch"] == "C"
            and f["active"]
            and f["basis"] == "pilot/1"
        )
    if q == "effect":
        return f["dispatch"] == f["settlement"]
    if q in ("then", "now"):
        return f["review"] == "adverse" and f["reviewTime"] <= 2
    return f["reader1"] != f["reader2"]


def well_typed(k, v):
    if k in ("A", "B", "C", "D", "Cbound", "reviewTime"):
        return type(v) is int and 0 <= v < 2**32
    if k in ("active", "evaluatedC") or k.startswith("link"):
        return type(v) is bool
    if type(v) is not str or len(v) > 128:
        return False
    v.encode("utf-8")
    return v in {
        "settlement": ("C", "none"),
        "review": ("adverse", "clear"),
        "dispatch": ("B", "C"),
        "grant": ("B", "C"),
        "evaluated": ("A", "AB"),
        "order": ("ABC", "ABCD"),
        "rule": ("minimum",),
        "alternate": ("maximum",),
    }.get(k, (v,))


def unpack(g):
    if set(g) != {"nodes", "edges"}:
        raise ValueError()
    nodes = g["nodes"]
    if len(nodes) != 3 or len(g["edges"]) != 2:
        raise ValueError()
    links = {label: (a, b, props) for a, b, label, props in g["edges"]}
    occ, root, anchor = links["anchors"]
    parent, leaf, body = links["claim_child"]
    if parent != root or len({occ, root, leaf}) != 3:
        raise ValueError()
    if anchor != {"type": "baton.claims@1.Anchor"} or body != {
        "type": "baton.claims@1.Body",
        "role": "body",
    }:
        raise ValueError()
    for ref, typ, kind in (
        (occ, "ClaimOccurrence", "occurrence"),
        (root, "Scope", "scope"),
        (leaf, "Atom", "atom"),
    ):
        if nodes[ref]["type"] != "baton.claims@1." + typ or nodes[ref]["kind"] != kind:
            raise ValueError()
    if type(nodes[occ]["source"]) is not str:
        raise ValueError()
    nodes[occ]["source"].encode("utf-8")
    if occ != "occ:" + nodes[occ]["source"]:
        raise ValueError()
    atom = nodes[leaf]
    if (
        set(atom) != {"kind", "predicate", "type", "value"}
        or set(nodes[root]) != {"tick", "kind", "type"}
        or set(nodes[occ]) != {"kind", "source", "type"}
    ):
        raise ValueError()
    if type(nodes[root]["tick"]) is not int or not well_typed(
        atom["predicate"], atom["value"]
    ):
        raise ValueError()
    return nodes[root]["tick"], atom["predicate"], atom["value"]


def verify(raw, trust, expected_context=None, expected_authority=None):
    invalid = ("invalid", None)
    try:
        if not isinstance(trust, dict):
            return invalid
        if expected_authority is not None and trust.get("authority") != expected_authority:
            return invalid
        if expected_context is not None and trust.get("context") != expected_context:
            return invalid
        if trust["access"] != "allow":
            return "denied", None
        if hashlib.sha256(raw).hexdigest() != trust["digest"]:
            return invalid
        context, rows = json.loads(raw)
        q, who, scope, tick, basis, law, n = context
        if (
            context != trust["context"]
            or (expected_context is not None and context != expected_context)
            or basis != "pilot/1"
            or type(tick) is not int
            or not 1 <= tick <= 4
            or type(law) is not int
            or law != 1
            or q not in NEEDS
            or type(n) != int
            or not 0 <= n <= 1000
        ):
            return invalid
        if (who, scope) not in (("Alice", "local"), ("Bob", "global")):
            return "denied", None
        values = {}
        conflict = False
        seen = set()
        for graph in rows:
            if seen.intersection(graph["nodes"]):
                return invalid
            seen.update(graph["nodes"])
            when, key, v = unpack(graph)
            if when > min(tick, CUT.get(q, 4)) or when < 1:
                return invalid
            if key in values and values[key] != v:
                conflict = True
            values[key] = v
        required = set(NEEDS[q].split())
        if q in ("winner", "counterfactual"):
            required.update(values.get("order", "ABC"))
        required.update(f"link{i}" for i in range(n))
        if values.keys() - required:
            return invalid
        if conflict:
            return "inconsistent", None
        if required - values.keys():
            return "underdetermined", None
        if any(values[f"link{i}"] is not True for i in range(n)):
            return invalid
        if "order" in values and values["order"] not in (
            ["ABC"] if who == "Alice" else ["ABC", "ABCD"]
        ):
            return invalid
        if (
            values.get("rule", "minimum") != "minimum"
            or values.get("alternate", "maximum") != "maximum"
        ):
            return invalid
        return "established", answer(values, q)
    except (KeyError, TypeError, ValueError, IndexError, AttributeError):
        return invalid
