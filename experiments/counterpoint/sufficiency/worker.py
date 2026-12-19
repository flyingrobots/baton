"""Separate authority, acquisition, and verification workers, run through guard.py."""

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


def prepare_authority():
    from authority import pin_audit

    catalog, catalog_load = measure(source)
    pinned = pin_audit(catalog)
    (root / "authority.json").write_bytes(
        encode([[ctx, binding] for ctx, binding, _ in pinned])
    )
    print(
        json.dumps(
            {
                "catalog_load": catalog_load,
                "catalog_bytes": (root / "catalog").stat().st_size,
                "setup_ms": [ms for _, _, ms in pinned],
            }
        )
    )


def prepare():
    from producer import probe_witnesses
    from stopping import check as proof

    tests = probe_witnesses(source())
    (root / "questions").write_bytes(encode([w for _, _, w, _, _ in tests]))
    print(
        json.dumps(
            [
                proof(),
                [[q, name, expected, ms] for q, name, _, expected, ms in tests],
            ]
        )
    )


def examine():
    from verifier import verify

    wires = json.loads((root / "questions").read_bytes())
    authority_rows = json.loads((root / "authority.json").read_bytes())
    check(len(wires) == len(authority_rows), "wire/authority count mismatch")
    results = []
    for w, (expected_ctx, binding) in zip(wires, authority_rows, strict=True):
        raw = encode(w)
        answer, elapsed = measure(
            verify,
            raw,
            binding,
            expected_ctx,
            "fixture/study3/1",
        )
        results.append([answer, elapsed[1] // 1000000])
    print(json.dumps(results))


def authorize(kind, n):
    """Independent fixture authority worker: pins per-request context & digests."""
    from authority import Q, history, pin_binding, request_context

    catalog, catalog_load = measure(source)
    catalog_bytes = (root / "catalog").stat().st_size
    rows = history(None, kind, n)
    records = []
    for q in Q:
        ctx = request_context(q, n=n if kind == "relevant" else 0)
        for warm in (0, 1):
            binding, setup = measure(pin_binding, rows, catalog, ctx)
            if warm == 0:
                (root / (q + ".trust")).write_bytes(
                    encode({"expected_context": ctx, "binding": binding})
                )
            else:
                expected_blob = encode({"expected_context": ctx, "binding": binding})
                check((root / (q + ".trust")).read_bytes() == expected_blob, q)
            records.append([q, warm, setup, len(encode(binding))])
    print(
        json.dumps(
            [
                records,
                {
                    "design": "prebuilt-native-catalog",
                    "catalog_load": catalog_load,
                    "catalog_bytes": catalog_bytes,
                },
                resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
            ]
        )
    )


def produce(kind, n):
    """Untrusted producer worker: scans raw source records BEFORE materializing selected evidence."""
    from producer import (
        Q,
        context,
        direct_records,
        discover_records,
        expand_records,
        history,
        materialize_selected,
    )

    raw_rows = history(None, kind, n)
    input_bytes = len(encode(raw_rows))
    source_rows, projection_cost = measure(expand_records, raw_rows)
    projected_bytes = len(encode(source_rows))
    catalog, catalog_load = measure(source)
    catalog_bytes = (root / "catalog").stat().st_size
    records = []
    for q in Q:
        ctx = context(q, n=n if kind == "relevant" else 0)
        for warm in (0, 1):
            selected, discovery = measure(discover_records, source_rows, ctx)

            def build_witness():
                graphs = materialize_selected(selected, catalog)
                return encode([ctx, graphs])

            raw, construction = measure(build_witness)
            baseline, full = measure(direct_records, source_rows, ctx)
            check(baseline == Q[q][2], q)
            if warm == 0:
                (root / q).write_bytes(raw)
            else:
                check((root / q).read_bytes() == raw, q)
            records.append(
                [
                    q,
                    warm,
                    discovery,
                    construction,
                    full,
                    input_bytes,
                    projected_bytes,
                    len(encode(selected)),
                    len(raw),
                ]
            )
    print(
        json.dumps(
            [
                records,
                {
                    "design": "prebuilt-native-catalog",
                    "catalog_load": catalog_load,
                    "catalog_bytes": catalog_bytes,
                    "projection_cost": projection_cost,
                },
                resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
            ]
        )
    )


def consume():
    """Consumer worker: verifies untrusted witnesses against independently pinned authority bindings."""
    from verifier import verify

    results = []
    for path in sorted(root.glob("*.trust")):
        pinned = json.loads(path.read_bytes())
        expected_ctx = pinned["expected_context"]
        binding = pinned["binding"]
        raw = path.with_suffix("").read_bytes()
        for warm in (0, 1):
            if not isinstance(expected_ctx, list) or not expected_ctx or expected_ctx[0] != path.stem:
                answer, cost = ("invalid", None), [0, 0]
            else:
                answer, cost = measure(
                    verify, raw, binding, expected_ctx, "fixture/study3/1"
                )
            results.append([path.stem, warm, answer, cost])
    print(json.dumps([results, resource.getrusage(resource.RUSAGE_SELF).ru_maxrss]))


if __name__ == "__main__":
    match sys.argv[3:]:
        case ["prepare-authority"]:
            prepare_authority()
        case ["prepare"]:
            prepare()
        case ["examine"]:
            examine()
        case ["authorize", kind, n]:
            authorize(kind, int(n))
        case ["produce", kind, n]:
            produce(kind, int(n))
        case ["consume"]:
            consume()
        case _:
            raise ValueError(sys.argv)
