"""Separate acquisition and verification workers, run through guard.py."""

import json
import os
import resource
import sys
import time
from pathlib import Path

root = Path(os.environ["TMPDIR"])


def measure(fn, *args):
    start = time.perf_counter_ns()
    cpu = time.process_time_ns()
    result = fn(*args)
    return result, [time.process_time_ns() - cpu, time.perf_counter_ns() - start]


def encode(x):
    return json.dumps(x, sort_keys=True, separators=(",", ":")).encode()


def check(cond, why):
    if not cond:
        raise ValueError(why)


def source():
    with (root / "catalog").open() as stream:
        return {tuple(r): g for r, g in map(json.loads, stream)}


def prepare():
    from producer import probes
    from stopping import check as proof

    tests = probes(source())
    (root / "questions").write_bytes(encode([[w, t] for _, _, w, t, _, _ in tests]))
    print(
        json.dumps(
            [
                proof(),
                [[q, name, expected, ms] for q, name, _, _, expected, ms in tests],
            ]
        )
    )


def examine():
    from verifier import verify

    results = []
    for w, t in json.loads((root / "questions").read_bytes()):
        raw = encode(w)
        answer, elapsed = measure(verify, raw, t)
        results.append([answer, elapsed[1] // 1000000])
    print(json.dumps(results))


def produce(kind, n):
    from producer import Q, context, direct, discover, history, materialize, seal

    catalog = source()
    store = materialize(history(None, kind, n), catalog)
    size = len(encode(store))
    records = []
    for q in Q:
        ctx = context(q, n=n if kind == "relevant" else 0)
        for warm in (0, 1):
            anchor, setup = measure(seal, store, ctx)
            rows, discovery = measure(discover, store, ctx)
            raw, construction = measure(encode, [ctx, rows])
            baseline, full = measure(direct, store, ctx)
            check(baseline == Q[q][2], q)
            if warm == 0:
                (root / q).write_bytes(raw)
                (root / (q + ".trust")).write_bytes(encode(anchor))
            else:
                check((root / q).read_bytes() == raw, q)
            records.append(
                [
                    q,
                    warm,
                    setup,
                    discovery,
                    construction,
                    full,
                    size,
                    len(encode(rows)),
                    len(raw),
                    len(encode(anchor)),
                ]
            )
    print(json.dumps([records, resource.getrusage(resource.RUSAGE_SELF).ru_maxrss]))


def consume():
    from verifier import verify

    results = []
    for path in sorted(root.glob("*.trust")):
        anchor = json.loads(path.read_bytes())
        raw = path.with_suffix("").read_bytes()
        for warm in (0, 1):
            answer, cost = measure(verify, raw, anchor)
            results.append([path.stem, warm, answer, cost])
    print(json.dumps([results, resource.getrusage(resource.RUSAGE_SELF).ru_maxrss]))


match sys.argv[3:]:
    case ["prepare"]:
        prepare()
    case ["examine"]:
        examine()
    case ["produce", kind, n]:
        produce(kind, int(n))
    case ["consume"]:
        consume()
    case _:
        raise ValueError(sys.argv)
