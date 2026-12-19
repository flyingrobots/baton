"""Counterpoint's synthetic, fixed-task host. No command or model execution."""

import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from journal import Crash, Grant, Hold, Journal, digest, encode, historical, require

raw = Path(__file__).with_name("corpus.json").read_bytes()
require(
    digest(raw) == "18e1bda4e3f64e41d72a81855906be3e76d3e297ad581c68c1cbbe717254f794"
)
CORPUS = json.loads(raw)
TASK = CORPUS["task"]


def distance(old: bytes, new: bytes) -> int:
    prefix = 0
    while prefix < min(len(old), len(new)) and old[prefix] == new[prefix]:
        prefix += 1
    suffix = 0
    while (
        suffix + 4096 <= min(len(old), len(new)) - prefix
        and old[len(old) - suffix - 4096 : len(old) - suffix]
        == new[len(new) - suffix - 4096 : len(new) - suffix]
    ):
        suffix += 4096
    while (
        suffix < min(len(old), len(new)) - prefix
        and old[-1 - suffix] == new[-1 - suffix]
    ):
        suffix += 1
    return len(old) + len(new) - 2 * (prefix + suffix)


def assess(base: bytes, data: bytes) -> dict:
    link, _, rest = data.partition(b"\n")
    valid = (
        bool(re.fullmatch(rb"\[[^\]\r\n]+\]\(#installation\)", link))
        and rest == base.partition(b"\n")[2]
    )
    return {"valid": valid, "cost": distance(base, data), "patch": digest(data)}


def proposal(root: Path, path: str, data: bytes) -> None:
    require(path == TASK["path"] and len(data) <= 131072)
    with (root / path).open("xb") as f:
        f.write(data)


def decide(
    root: Path, base: bytes, order: str, mode: str, jobs: int, allowance: int = 5
) -> dict:
    require(mode in ("single", "fallback", "counterpoint") and 1 <= jobs <= 3)
    labels = list(dict.fromkeys(order[:1] if mode == "single" else order))
    require(0 < len(labels) <= allowance <= TASK["maxAttempts"])
    basis = digest(base)

    def attempt(label: str) -> dict:
        data = CORPUS["edits"][label].encode() + base[len(TASK["base"].encode()) :]
        key = digest(encode([basis, digest(data)]))
        folder = root / ("private-" + key)
        folder.mkdir()
        proposal(folder, TASK["path"], data)
        actual = (folder / TASK["path"]).read_bytes()
        item = assess(base, actual)
        (folder / TASK["path"]).rename(root / key)
        return dict(item, id=key, label=label)

    results = []
    if mode == "counterpoint" and jobs > 1:
        with ThreadPoolExecutor(max_workers=jobs) as pool:
            results = list(pool.map(attempt, labels))
    else:
        for label in labels:
            results.append(attempt(label))
            if mode == "fallback" and results[-1]["valid"]:
                break
    passing = sorted(
        (p for p in results if p["valid"]), key=lambda p: (p["cost"], p["id"])
    )
    return {
        "attempts": results,
        "basis": basis,
        "mode": mode,
        "choice": passing[0]["label"] if passing else None,
        "prefer": None,
    }


def execute(
    root: Path, case: dict, mode: str, width: int, jobs: int, padding: int
) -> dict:
    require(
        width in (1, 3, 5) and padding in (0, 65536) and TASK["id"] in TASK["ready"]
    )
    root.mkdir(mode=0o700)
    base = TASK["base"].encode() + b"x" * padding
    evidence = decide(root, base, case["order"][:width], mode, jobs)
    if "prefer" in case:
        evidence["prefer"] = case["prefer"]
        evidence["choice"] = next(
            (
                p["label"]
                for p in evidence["attempts"]
                if p["valid"] and p["label"] == case["prefer"]
            ),
            None,
        )
    journal = Journal.create(root, base, evidence)
    choice = historical(journal.read())
    accepted = False
    cost = None
    if choice:
        require(choice in CORPUS["oracle"]["valid"])
        grant = Grant(root.name, 1, choice, 1)
        if case.get("drift"):
            journal.target.write_bytes(b"changed basis")
            try:
                journal.claim(grant)
            except Hold:
                require(journal.target.read_bytes() == b"changed basis")
            else:
                raise AssertionError("promoted stale basis")
        else:
            journal.claim(grant)
            try:
                journal.apply(grant, crash=case.get("crash", False))
            except Crash:
                require(Journal(root).recover() == "success")
            expected = CORPUS["edits"][choice].encode() + b"x" * padding
            require(
                journal.target.read_bytes() == expected
                and journal.read()[-1]["kind"] == "success"
            )
            cost = distance(base, expected)
            accepted = True
    require(historical(Journal(root).read()) == choice)
    return {
        "case": case["id"],
        "accepted": accepted,
        "choice": choice,
        "cost": cost,
        "attempts": len(evidence["attempts"]),
    }
