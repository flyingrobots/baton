"""Validate matched cells and report per-batch medians from NDJSON."""

import itertools
import json
import statistics
import sys
from collections import defaultdict

from study import CORPUS, require

groups = defaultdict(list)
for line in sys.stdin:
    row = json.loads(line)
    groups[row["mode"], row["width"], row["padding"], row["warm"]].append(row)
cells = list(
    itertools.product(["single", "fallback", "serial", "parallel"], [1, 3, 5])
) + [("copy", 1)]
require(len(groups) == len(cells) * 4)
print(
    "padding,warm,mode,width,accepted,attempts,invalid,duplicates,cpu_ms,wall_ms,peak_rss_bytes,logical_bytes,extra_cpu_ms,extra_bytes"
)
for pad, warm in itertools.product([0, 65536], [False, True]):
    for mode, width in cells:

        def metric(n, key, mode=mode, pad=pad, warm=warm):
            return statistics.median(r[key] for r in groups[mode, n, pad, warm])

        rows = groups[mode, width, pad, warm]
        require(sorted(r["round"] for r in rows) == list(range(10)))
        cases = rows[0]["cases"]
        require(all(r["cases"] == cases for r in rows))
        require(len(cases) == (0 if mode == "copy" else 10))
        if mode == "parallel":
            require(cases == groups["serial", width, pad, warm][0]["cases"])
        invalid = duplicates = 0
        for i, (choice, accepted, cost, count) in enumerate(cases):
            case = CORPUS["cases"][i]
            order = case["order"][:width]
            labels = list(dict.fromkeys(order))[:count]
            valid = [c for c in labels if c in CORPUS["oracle"]["valid"]]
            require(choice is None or choice in valid)
            require(accepted == (choice is not None and not case.get("drift", False)))
            invalid += count - len(valid)
            if mode in ("parallel", "serial"):
                duplicates += width - count

        def marginal(key, width=width, metric=metric):
            return (
                (metric(width, key) - metric(1, key)) / (width - 1) if width > 1 else 0
            )

        print(
            pad,
            int(warm),
            mode,
            width,
            sum(c[1] for c in cases),
            sum(c[3] for c in cases),
            invalid,
            duplicates,
            round(metric(width, "cpu_ns") / 1e6, 3),
            round(metric(width, "wall_ns") / 1e6, 3),
            max(r["rss"] for r in rows),
            int(metric(width, "bytes")),
            round(marginal("cpu_ns") / 1e6, 3),
            marginal("bytes"),
            sep=",",
        )
