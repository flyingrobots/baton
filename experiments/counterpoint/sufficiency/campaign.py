"""Run from sufficiency with a freshly built catalog path."""

import hashlib
import json
import os
import random
import shutil
import sys
import tempfile
from pathlib import Path

from producer import F, Q, encode, expected

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from guard import run


def check(value, why):
    if not value:
        raise ValueError(why)


def worker(directory, *args):
    return json.loads(run(["s3", *args], shared=directory))


def trio(catalog):
    """Create isolated authority, producer, and verifier temp directories."""
    a = tempfile.TemporaryDirectory(delete=False)
    p = tempfile.TemporaryDirectory(delete=False)
    v = tempfile.TemporaryDirectory(delete=False)
    shutil.copyfile(catalog, Path(a.name, "catalog"))
    shutil.copyfile(catalog, Path(p.name, "catalog"))
    return a, p, v


def audit(catalog):
    a, p, v = trio(catalog)
    auth_meta = worker(a, "prepare-authority")
    proof, labels = worker(p, "prepare")
    src = Path(p.name, "questions")
    auth_src = Path(a.name, "authority.json")
    shutil.copyfile(src, Path(v.name, "questions"))
    shutil.copyfile(auth_src, Path(v.name, "authority.json"))
    wires = json.loads(src.read_bytes())
    authority_rows = json.loads(auth_src.read_bytes())
    verdicts = worker(v, "examine")
    seen = {}
    results = []
    for (q, name, want, prod_ms), wire, (_, trust), auth_ms, (got, timing) in zip(
        labels, wires, authority_rows, auth_meta["setup_ms"], verdicts, strict=True
    ):
        check(encode(got) == encode(want), (q, name, want, got))
        blob = encode([wire, trust, got])
        seen[q, name] = blob
        results.append(
            [
                q,
                name,
                got,
                len(blob),
                hashlib.sha256(blob).hexdigest(),
                auth_ms,
                prod_ms,
                timing,
            ]
        )
    for q, keys in Q.items():
        check(seen[q, "restricted"] == seen[q, "omit/" + keys[1][0]], q)
    for q, tail in [("winner", ""), ("winner", "-gap"), ("then", "-review")]:
        check(seen[q, "plain" + tail] == seen[q, "hidden" + tail], tail)
    a.cleanup()
    p.cleanup()
    v.cleanup()
    return {
        "proof": proof,
        "observations": results,
        "example": [wires[0], authority_rows[0][1]],
    }


def campaign(catalog):
    cells = [(k, n) for k in F["padding"] for n in F["counts"]]
    rng = random.Random(F["seed"])
    for i in range(10):
        rng.shuffle(cells)
        for k, n in cells:
            a, p, v = trio(catalog)
            auth_rows, auth_setup, auth_rss = worker(a, "authorize", k, str(n))
            prod_rows, prod_setup, prod_rss = worker(p, "produce", k, str(n))
            for q in Q:
                shutil.copyfile(Path(p.name, q), Path(v.name, q))
                shutil.copyfile(
                    Path(a.name, q + ".trust"), Path(v.name, q + ".trust")
                )
            outcomes, peak = worker(v, "consume")
            auth_map = {(q, w): (setup, trust_bytes) for q, w, setup, trust_bytes in auth_rows}
            costs = {}
            for q, w, answer, cost in outcomes:
                check(encode(answer) == encode(expected(Q[q][2])), (q, k, n, answer))
                costs[q, w] = cost
            for row in prod_rows:
                q, warm, discovery, construction, full, input_bytes, projected_bytes, selected_bytes, witness_bytes = row
                setup, trust_bytes = auth_map[q, warm]
                print(
                    json.dumps(
                        [
                            i,
                            k,
                            n,
                            q,
                            warm,
                            setup,
                            discovery,
                            construction,
                            full,
                            input_bytes,
                            projected_bytes,
                            selected_bytes,
                            witness_bytes,
                            trust_bytes,
                            costs[q, warm],
                            auth_setup,
                            prod_setup,
                            auth_rss,
                            prod_rss,
                            peak,
                        ],
                        separators=(",", ":"),
                    )
                )
            sys.stdout.flush()
            a.cleanup()
            p.cleanup()
            v.cleanup()


if __name__ == "__main__":
    catalog = Path(sys.argv[1]).resolve()
    os.chdir(Path(__file__).resolve().parent.parent)
    results = audit(catalog)
    if sys.argv[2:] == ["measure"]:
        campaign(catalog)
    else:
        print(json.dumps(results, indent=2))
