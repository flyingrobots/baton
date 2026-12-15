"""Grade every available alternative outside the strategy measurements."""

import json
import re
import sys
import time

from study import CORPUS, require


def score(edit):
    words = re.findall(r"[a-z]+", edit.split("]")[0].lower())
    return int(bool({"install", "setup"}.intersection(words))) + int(
        words[0] == "install"
    )


def best(case, width):
    scores = {}
    for label in sorted(set(case["order"][:width])):
        if label in CORPUS["oracle"]["valid"]:
            value = score(CORPUS["edits"][label])
            if not case.get("drift") and label == case.get("prefer", label):
                scores[label] = value
    return [label for label, value in scores.items() if value == max(scores.values())]


def grade(keys, rows):
    return [
        int(row[1] and row[0] in winners) if winners else None
        for winners, row in zip(keys, rows, strict=True)
    ]


def report(data):
    for i in range(10):
        for width in [1, 3, 5]:
            batch = [
                r
                for r in data
                if r["width"] == width and r["round"] == i and r["mode"] != "copy"
            ]
            require(len(batch) == 16)
            start = time.perf_counter_ns()
            cpu = time.process_time_ns()
            keys = [best(case, width) for case in CORPUS["cases"]]
            grades = {}
            for row in batch:
                credits = grade(keys, row["cases"])
                require(grades.setdefault(row["mode"], credits) == credits)
            cpu = time.process_time_ns() - cpu
            wall = time.perf_counter_ns() - start
            require(grades["serial"] == grades["parallel"])
            print(
                json.dumps(
                    {
                        "round": i,
                        "width": width,
                        "best": keys,
                        "credit": grades,
                        "cpu_ns": cpu,
                        "wall_ns": wall,
                    }
                )
            )


if __name__ == "__main__":
    report([json.loads(line) for line in sys.stdin])
