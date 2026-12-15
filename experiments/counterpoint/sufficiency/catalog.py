"""Build native WARP patches once, then retain their typed graph readings."""

import hashlib
import json
import os
import sys
import tempfile
from pathlib import Path

from producer import F, encode, history, probes

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from guard import run


def build():
    rows = set()
    probes(collect=rows)
    for kind in F["padding"]:
        rows.update(tuple(row) for row in history(None, kind, 1000))
    entries = {}
    for r in sorted(rows):
        key = hashlib.sha256(encode(r)).hexdigest()[:24]
        if key in entries:
            raise ValueError("collision")
        entries[key] = r
    keys = list(entries)
    for start in range(0, len(keys), 200):
        batch = keys[start : start + 200]
        folder = tempfile.TemporaryDirectory(delete=False)
        commands = []
        for key in batch:
            _, _, _, t, k, v = entries[key]
            commands.append([key, f"at({t},{k}={json.dumps(v)})"])
        Path(folder.name, "request").write_bytes(encode(commands))
        graph = {k: {"nodes": {}, "edges": []} for k in batch}
        for line in run(["warp"], shared=folder).splitlines():
            tag, src, *rest = json.loads(line)
            g = graph[src.split("/")[0][4:]]
            if tag == "node":
                g["nodes"][src] = rest[0]
            else:
                g["edges"].append([src, *rest])
        for k, g in graph.items():
            if len(g["nodes"]) != 3 or len(g["edges"]) != 2:
                raise ValueError("lost graph data")
            g["edges"].sort()
            print(json.dumps([entries[k], g], separators=(",", ":")), flush=True)
        folder.cleanup()


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent.parent)
    build()
