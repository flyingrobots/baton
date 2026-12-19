"""macOS launcher for one isolated test or measurement process at a time."""

import itertools
import json
import os
import random
import resource
import runpy
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

M = 1024**2


def limits():
    for key, value in [
        (resource.RLIMIT_CORE, 0),
        (resource.RLIMIT_CPU, 30),
        (resource.RLIMIT_FSIZE, 8 * M),
    ]:
        resource.setrlimit(key, (value, value))


def run(args, timeout=60, shared=None, expected=0):
    directory = shared or tempfile.TemporaryDirectory(delete=False)
    root = Path(directory.name).resolve()
    try:
        policy = (
            "(version 1)(allow default)(deny network*)(deny process-fork)(deny file-write*)(allow file-write* (subpath "
            + json.dumps(str(root))
            + ')(literal "/dev/null"))'
        )
        log = root / (
            "output" if shared is None else "log-" + str(len(list(root.glob("log-*"))))
        )
        deadline = time.monotonic() + timeout
        cmd = [sys.executable, "-IBu", "guard.py", "worker", *args]
        if args == ["warp"]:
            cmd = [
                shutil.which("bun") or "bun",
                "--no-install",
                "sufficiency/materialize.ts",
            ]
        with log.open("wb") as out:
            child = subprocess.Popen(
                [
                    "/usr/bin/sandbox-exec",
                    "-p",
                    policy,
                    *cmd,
                ],
                env={"TMPDIR": str(root), "PATH": "/usr/bin:/bin"},
                stdout=out,
                stderr=out,
            )
            try:
                while child.poll() is None:
                    sample = subprocess.run(
                        ["/bin/ps", "-o", "rss=", "-p", str(child.pid)],
                        capture_output=True,
                        check=False,
                        timeout=2,
                    )
                    if child.poll() is not None:
                        break
                    sample.check_returncode()
                    rss = (
                        int(sample.stdout) * 1024
                        + resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
                    )
                    size = 0
                    for path in root.rglob("*"):
                        try:
                            size += path.stat().st_blocks * 512
                        except FileNotFoundError:
                            continue
                    if rss > 1024 * M:
                        raise RuntimeError("memory stop")
                    if size > 512 * M:
                        raise RuntimeError("storage stop")
                    if time.monotonic() > deadline:
                        raise RuntimeError("deadline stop")
                    if shutil.disk_usage(root).free < 50 * 1024 * M:
                        raise RuntimeError("host space stop")
                    time.sleep(0.025)
            finally:
                if child.poll() is None:
                    child.kill()
                child.wait()
        output = log.read_text()
        if child.returncode != expected:
            raise RuntimeError((child.returncode, output))
    except BaseException as exc:
        print(f"Stopped {args!r} ({exc}). Evidence retained in {root}", file=sys.stderr)
        raise
    if shared is None:
        directory.cleanup()
    return output


if __name__ == "__main__":
    if sys.platform != "darwin":
        raise SystemExit("requires macOS")
    os.chdir(Path(__file__).resolve().parent)
    if sys.argv[1:2] == ["worker"]:
        limits()
        sys.path.insert(0, str(Path.cwd()))
        if sys.argv[2:3] == ["s3"]:
            os.chdir("sufficiency")
            sys.path.insert(0, str(Path.cwd()))
            runpy.run_path("worker.py", run_name="__main__")
            sys.exit(0)
        if sys.argv[2:3] == ["fault"]:
            from death import worker

            worker(*sys.argv[3:])
            sys.exit(0)
        if sys.argv[2:] == ["selection"]:
            runpy.run_path("selection.py", run_name="__main__")
            sys.exit(0)
        if sys.argv[2:] == ["test"]:
            sys.argv = ["unittest", "discover", "-v"]
            runpy.run_module("unittest", run_name="__main__")
        else:
            sys.argv = sys.argv[2:]
            runpy.run_path("bench.py", run_name="__main__")
    elif sys.argv[1:] == ["test"]:
        print(run(["test"]))
    elif sys.argv[1:] == ["selection"]:
        print(run(["selection"]), end="")
    elif sys.argv[1:] == ["measure"]:
        cells = list(
            itertools.product(
                ["single", "fallback", "serial", "parallel"], [1, 3, 5], [0, 65536]
            )
        ) + [("copy", 1, p) for p in (0, 65536)]
        rng = random.Random(1701)
        for i in range(10):
            rng.shuffle(cells)
            for cell in cells:
                print(run(["bench.py", str(i), *map(str, cell)]), end="", flush=True)
    else:
        raise SystemExit("use test, selection or measure")
