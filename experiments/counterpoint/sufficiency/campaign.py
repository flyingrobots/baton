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


def pair(catalog):
    p = tempfile.TemporaryDirectory(delete=False)
    v = tempfile.TemporaryDirectory(delete=False)
    shutil.copyfile(catalog, Path(p.name, "catalog"))
    return p, v


def audit(catalog):
    p, v = pair(catalog)
    proof, labels = worker(p, "prepare")
    src = Path(p.name, "questions")
    shutil.copyfile(src, Path(v.name, "questions"))
    wires = json.loads(src.read_bytes())
    verdicts = worker(v, "examine")
    seen = {}
    results = []
    for (q, name, want, setup), (wire, trust), (got, timing) in zip(
        labels, wires, verdicts, strict=True
    ):
        check(encode(got) == encode(want), (q, name, want, got))
        blob = encode([wire, trust, got])
        seen[q, name] = blob
        results.append(
            [q, name, got, len(blob), hashlib.sha256(blob).hexdigest(), setup, timing]
        )
    for q, keys in Q.items():
        check(seen[q, "restricted"] == seen[q, "omit/" + keys[1][0]], q)
    for q, tail in [("winner", ""), ("winner", "-gap"), ("then", "-review")]:
        check(seen[q, "plain" + tail] == seen[q, "hidden" + tail], tail)
    p.cleanup()
    v.cleanup()
    return {"proof": proof, "observations": results, "example": wires[0]}


def campaign(catalog):
    cells = [(k, n) for k in F["padding"] for n in F["counts"]]
    rng = random.Random(F["seed"])
    for i in range(10):
        rng.shuffle(cells)
        for k, n in cells:
            p, v = pair(catalog)
            rows, rss = worker(p, "produce", k, str(n))
            for q in Q:
                for suffix in ("", ".trust"):
                    shutil.copyfile(Path(p.name, q + suffix), Path(v.name, q + suffix))
            outcomes, peak = worker(v, "consume")
            costs = {}
            for q, w, answer, cost in outcomes:
                check(encode(answer) == encode(expected(Q[q][2])), (q, k, n, answer))
                costs[q, w] = cost
            for row in rows:
                print(
                    json.dumps(
                        [i, k, n, *row, costs[row[0], row[1]], rss, peak],
                        separators=(",", ":"),
                    )
                )
            sys.stdout.flush()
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
