"""Check a prefix certificate against a separately trusted roster."""

import itertools
import json
from collections import defaultdict
from pathlib import Path


def decide(roster, values, reverse, mandatory, bound=0):
    if (
        not roster
        or len(set(roster)) != len(roster)
        or len(values) > len(roster)
        or mandatory is not None
        and mandatory not in roster
        or bound != 0
        or any(v is not None and (type(v) != int or v < 0) for v in values)
    ):
        return "invalid", None
    if mandatory is not None:
        pos = roster.index(mandatory)
        if pos < len(values):
            return "established", mandatory if values[pos] is not None else None
        return "underdetermined", None
    incumbent = None
    for pos, v in enumerate(values):
        if v is not None and (
            incumbent is None
            or v < values[incumbent]
            or reverse
            and v == values[incumbent]
        ):
            incumbent = pos
    if len(values) == len(roster) or (
        incumbent is not None and values[incumbent] == 0 and not reverse
    ):
        return "established", roster[incumbent] if incumbent is not None else None
    return "underdetermined", None


def oracle(roster, world, reverse, pref):
    order = roster[::-1] if reverse else roster
    possible = [
        i for i in order if pref in (None, i) and world[roster.index(i)] is not None
    ]
    return min(possible, key=lambda i: world[roster.index(i)], default=None)


def check():
    results = []
    for n in range(1, 6):
        roster = "ABCDE"[:n]
        counts = defaultdict(int)
        for reverse, pref in itertools.product((True, False), [None, *roster]):
            outcomes = defaultdict(set)
            for world in itertools.product((None, 0, 1, 2), repeat=n):
                answer = oracle(roster, world, reverse, pref)
                for k in range(n + 1):
                    outcomes[world[:k]].add(answer)
            for prefix, answers in outcomes.items():
                expected = (
                    ("established", next(iter(answers)))
                    if len(answers) == 1
                    else ("underdetermined", None)
                )
                actual = decide(roster, prefix, reverse, pref)
                if actual != expected:
                    raise ValueError((roster, prefix, actual, expected))
                counts[actual[0]] += 1
                counts["early"] += int(len(prefix) < n and actual[0] == "established")
        results.append(dict(width=n, **counts))
    old = json.loads(Path("../selection-final.json").read_bytes())
    checked = 0
    for row in old["report"]:
        if row["mode"] != "adaptive":
            continue
        for case, (choice, trace, _) in zip(old["inputs"], row["rows"], strict=True):
            domain = case["order"][: row["width"]]
            pref = case["preference"]
            if [v[0] for v in trace] != domain[: len(trace)]:
                raise ValueError("order")
            result = (
                ("established", None)
                if pref is not None and pref not in domain
                else decide(domain, [t[1] for t in trace], False, pref)
            )
            if result != ("established", choice):
                raise ValueError("regression")
            checked += 1
    return {"counts": results, "regressions": checked}
