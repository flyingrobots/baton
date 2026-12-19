"""One cold and warm pair on macOS. Use guard.py measure."""

import json
import resource
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from study import CORPUS, TASK, execute, require


def batch(round_id, mode, width, padding, warm):
    strategy = "counterpoint" if mode in ("serial", "parallel") else mode
    jobs = 3 if mode == "parallel" else 1
    rows = []
    retained = 0
    wall = time.perf_counter_ns()
    cpu = time.process_time_ns()
    for case in CORPUS["cases"]:
        with tempfile.TemporaryDirectory(
            delete=False, prefix="warm-" if warm else "cold-"
        ) as tmp:
            path = Path(tmp) / case["id"]
            if mode == "copy":
                path.mkdir()
                (path / "guide.md").write_bytes(TASK["base"].encode() + b"x" * padding)
            else:
                obs = execute(path, case, strategy, width, jobs, padding)
                rows.append(
                    [obs[k] for k in ("choice", "accepted", "cost", "attempts")]
                )
                (Path(tmp) / "observation.json").write_text(
                    json.dumps(obs), encoding="utf8"
                )
            retained += sum(
                p.stat().st_size
                for p in path.iterdir()
                if p.is_file() and not p.name.startswith("proof-")
            )
    cpu = time.process_time_ns() - cpu
    wall = time.perf_counter_ns() - wall
    peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    if rows:
        require(
            sum(row[1] for row in rows)
            == CORPUS["oracle"]["acceptanceCountsByWidth"][strategy][width // 2]
        )
    print(
        json.dumps(
            {
                "round": round_id,
                "mode": mode,
                "width": width,
                "padding": padding,
                "warm": warm,
                "cpu_ns": cpu,
                "wall_ns": wall,
                "rss": peak,
                "bytes": retained,
                "cases": rows,
            },
            separators=(",", ":"),
        )
    )


if __name__ == "__main__":
    for warm in (False, True):
        batch(int(sys.argv[1]), sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), warm)
