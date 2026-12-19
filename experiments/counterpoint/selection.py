"""Synthetic policy comparison. The scheduler here is serial."""

import itertools
import json
import random
import resource
import statistics
import time

from journal import require


def generate():
    rng = random.Random(91217)
    cases = []
    for family in ("route", "pack", "jobs"):
        for i in range(12):
            if family == "route":
                x, y = rng.sample(range(2, 14), 2)
                base = [x, y]
                path = "R" * x + "U" * y
                items = [path, "RL" + path, "UDUD" + path, path[:-1], "L" + path]
            else:
                base = [rng.randint(2, 8) for _ in range(i + 5)]
                order = list(range(len(base)))
                items = []
                for j in range(5):
                    rng.shuffle(order)
                    bins = [[], []] if family == "jobs" else []
                    for k in order:
                        loads = [sum(base[t] for t in b) for b in bins]
                        if family == "jobs":
                            b = loads.index(min(loads)) if j == 0 else rng.randrange(2)
                        else:
                            b = (
                                next(
                                    (
                                        n
                                        for n, v in enumerate(loads)
                                        if v + base[k] <= 10
                                    ),
                                    len(bins),
                                )
                                if j < 3
                                else len(bins)
                            )
                            if b == len(bins):
                                bins.append([])
                        bins[b].append(k)
                    if j == 4:
                        bins[0].append(0)
                    items.append(bins)
            ids = list(range(5))
            rng.shuffle(ids)
            cases.append(
                {
                    "id": f"{family}-{i + 1}",
                    "family": family,
                    "base": base,
                    "items": items,
                    "order": ids,
                    "preference": 1 if i % 4 == 3 else None,
                }
            )
    return cases


def loss(family, base, item):
    if family == "route":
        x = y = 0
        for step in item:
            if step not in "LRUD":
                return None
            x += (step == "R") - (step == "L")
            y += (step == "U") - (step == "D")
            if not (0 <= x <= base[0] and 0 <= y <= base[1]):
                return None
        return len(item) - sum(base) if [x, y] == base else None
    if sorted(itertools.chain.from_iterable(item)) != list(range(len(base))):
        return None
    loads = [sum(base[t] for t in b) for b in item]
    if family == "pack":
        return (
            len(loads) - (sum(base) + 9) // 10
            if all(0 < v <= 10 for v in loads)
            else None
        )
    require(family == "jobs")
    return max(loads) - (sum(base) + 1) // 2 if len(loads) == 2 else None


def select(case, width, mode):
    order = case["order"][:width]
    pref = case["preference"]
    if mode == "preference" and pref in order:
        order.remove(pref)
        order.insert(0, pref)
    trace = []
    best = None
    reason = "budget"
    for index in order:
        value = loss(case["family"], case["base"], case["items"][index])
        trace.append([index, value])
        if value is None:
            continue
        eligible = pref is None or pref == index
        if eligible and (best is None or value < best[1]):
            best = (index, value)
        if mode in ("fallback", "preference"):
            reason = "first-valid" if eligible else "mandate-hold"
            break
        if mode == "adaptive" and eligible and (value == 0 or pref is not None):
            reason = "sole" if pref is not None else "bound"
            break
    return (best[0] if best else None), trace, reason


def measure(cases):
    rng = random.Random(712)
    cells = list(
        itertools.product(
            (1, 3, 5), ("fallback", "preference", "adaptive", "exhaustive")
        )
    )
    timings = []
    outputs = {}
    for i in range(10):
        rng.shuffle(cells)
        for width, mode in cells:
            start = time.perf_counter_ns()
            cpu = time.process_time_ns()
            rows = [select(c, width, mode) for c in cases]
            cpu = time.process_time_ns() - cpu
            elapsed = time.perf_counter_ns() - start
            require(outputs.setdefault((width, mode), rows) == rows)
            del rows
            timings.append([i, width, mode, cpu, elapsed])
    return outputs, timings


def grade(c, w):
    valid = {}
    for k in c["order"][:w]:
        v = loss(c["family"], c["base"], c["items"][k])
        if v is not None and c["preference"] in (None, k):
            valid[k] = v
    return [k for k, v in valid.items() if v == min(valid.values())]


def main():
    cases = generate()
    outputs, timings = measure(cases)
    start = time.perf_counter_ns()
    cpu = time.process_time_ns()
    keys = {w: [grade(c, w) for c in cases] for w in (1, 3, 5)}
    cost = [time.process_time_ns() - cpu, time.perf_counter_ns() - start]
    samples = {(i, w, m): (cpu, wall) for i, w, m, cpu, wall in timings}
    report = []
    for (w, m), rows in sorted(outputs.items()):
        counts = [
            sum(r[0] is not None for r in rows),
            sum(r[0] in k for r, k in zip(rows, keys[w], strict=True)),
        ]
        times = [
            statistics.median(t[n] for t in timings if t[1:3] == [w, m]) / 1000
            for n in (3, 4)
        ]
        if m == "adaptive":
            require([r[0] for r in rows] == [r[0] for r in outputs[w, "exhaustive"]])
        report.append(
            {
                "width": w,
                "mode": m,
                "accepted": counts[0],
                "best": counts[1],
                "solvable": sum(map(bool, keys[w])),
                "attempts": sum(len(r[1]) for r in rows),
                "median_us": times,
                "paired_adaptive_minus_policy_us": [
                    statistics.median(
                        samples[i, w, "adaptive"][n] - samples[i, w, m][n]
                        for i in range(10)
                    )
                    / 1000
                    for n in (0, 1)
                ],
                "cpu_per_outcome_us": [times[0] / n for n in counts],
                "rows": rows,
            }
        )
    print(
        json.dumps(
            {
                "worker_peak_bytes": resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
                "inputs": cases,
                "best": keys,
                "grading_ns": cost,
                "measurements_ns": timings,
                "report": report,
            }
        )
    )


if __name__ == "__main__":
    main()
