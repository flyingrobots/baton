"""Run from this directory. Each worker executes in a separate sandbox."""

import json
import os
import signal
import sys
import tempfile
from pathlib import Path

from guard import run
from journal import Grant, Hold, Journal, require
from study import TASK, decide


def die():
    os.kill(os.getpid(), signal.SIGKILL)


def worker(stage, scenario):
    root = Path(os.environ["TMPDIR"]) / "operation"
    base = TASK["base"].encode()
    grant = Grant(root.name, 1, "A", 1)
    if stage == "writer":
        root.mkdir()
        j = Journal.create(root, base, decide(root, base, "CA", "counterpoint", 1))
        if scenario == "before":
            die()
        j.claim(grant)
        if scenario == "claimed":
            die()
        j.dispatch(grant)
        if scenario == "dispatch":
            die()
        if scenario != "settled":
            replace = os.replace

            def interrupt(src, dst):
                replace(src, dst)
                die()

            os.replace = interrupt
        j.write(grant)
        die()
    j = Journal(root)
    if stage == "restore":
        require(j.target.read_bytes() != base)
        j.target.write_bytes(base)
        (root / "proof-1").unlink()
        return
    if stage == "reconcile":
        import journal

        original = journal.append

        def interrupt_db(*args):
            original(*args)
            die()

        journal.append = interrupt_db
        j.recover()
        raise AssertionError("missed reconciliation")
    result = j.recover()
    expected = {
        "before": "selected",
        "claimed": "unknown",
        "dispatch": "unknown",
        "restore": "unknown",
    }.get(scenario, "success")
    require(result == expected)
    if scenario != "before":
        try:
            j.claim(Grant(root.name, 1, "C", 2))
        except Hold:
            pass
        else:
            raise AssertionError("second claim")
    if result == "unknown":
        try:
            j.release(grant)
        except Hold:
            require(scenario != "claimed")
        else:
            require(scenario == "claimed")
            j.claim(Grant(root.name, 2, "C", 2))
    events = j.read()
    require(sum(e["kind"] == "success" for e in events) == int(result == "success"))
    require(
        j.target.read_bytes()
        == (
            b"[Install](#installation)\n\n## Installation\n"
            if result == "success"
            else base
        )
    )
    print(
        json.dumps(
            {
                "scenario": scenario,
                "result": result,
                "events": [e["kind"] for e in events],
            }
        )
    )


if __name__ == "__main__":
    if sys.platform != "darwin":
        raise SystemExit("requires macOS")
    for i in range(10):
        for scenario in (
            "before",
            "claimed",
            "dispatch",
            "replace",
            "settled",
            "restore",
            "reconcile",
        ):
            directory = tempfile.TemporaryDirectory(delete=False)
            run(
                ["fault", "writer", scenario],
                shared=directory,
                expected=-signal.SIGKILL,
            )
            if scenario in ("restore", "reconcile"):
                run(
                    ["fault", scenario, scenario],
                    shared=directory,
                    expected=-signal.SIGKILL if scenario == "reconcile" else 0,
                )
            row = json.loads(run(["fault", "reader", scenario], shared=directory))
            print(json.dumps({"round": i, **row}), flush=True)
            directory.cleanup()
