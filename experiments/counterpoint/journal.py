"""Private disposable directory, one operation, cooperating writers only."""

import hashlib
import json
import os
import sqlite3
import stat
from collections.abc import Iterator
from contextlib import closing, contextmanager
from dataclasses import dataclass
from pathlib import Path


class Hold(Exception):
    """No permission or insufficient evidence."""


class Crash(Exception):
    """Deterministic interruption at a transaction boundary."""


def require(ok: bool) -> None:
    if not ok:
        raise Hold("operation held")


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def encode(value: object) -> bytes:
    return json.dumps(
        value, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode()


@dataclass(frozen=True)
class Grant:
    """Trusted fixture input. The host binds this to immutable proposal evidence."""

    operation: str
    epoch: int
    winner: str
    attempt: int


def validate(history: list[dict]) -> dict:
    previous = "0" * 64
    for i, event in enumerate(history):
        require(event["index"] == i and event["previous"] == previous)
        previous = digest(encode(event))
    require(bool(history) and history[0]["kind"] == "evaluated")
    return history[0]["data"]


def historical(history: list[dict]) -> str | None:
    evidence = validate(history)
    require(len(history) >= 2 and history[1]["kind"] == "selected")
    passing = [p for p in evidence["attempts"] if p["valid"]]
    if evidence["prefer"]:
        passing = [p for p in passing if p["label"] == evidence["prefer"]]
    chosen = min(passing, key=lambda p: (p["cost"], p["id"]), default=None)
    label = chosen["label"] if chosen else None
    require(history[1]["data"] == label)
    return label


def alternative(history: list[dict], preference: str) -> dict:
    evidence = validate(history)
    require(any(p["label"] == preference and p["valid"] for p in evidence["attempts"]))
    return {"parent": digest(encode(history[-1])), "choice": preference}


def append(db: sqlite3.Connection, events: list[dict], kind: str, data: object) -> None:
    event = {
        "index": len(events),
        "previous": digest(encode(events[-1])) if events else "0" * 64,
        "kind": kind,
        "data": data,
    }
    payload = encode(event)
    db.execute(
        "INSERT INTO events VALUES (?,?,?)", (len(events), payload, digest(payload))
    )
    db.execute(
        "INSERT OR REPLACE INTO head VALUES (1,?,?)", (len(events), digest(payload))
    )
    events.append(event)


def sync_directory(root: Path) -> None:
    fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def identity(path: Path) -> list[int]:
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and info.st_size <= 131072)
    return [info.st_dev, info.st_ino, info.st_ctime_ns]


class Journal:
    """SQLite BEGIN IMMEDIATE serializes claims, fencing and the actual replacement."""

    def __init__(self, root: Path):
        self.root = root
        self.target = root / "guide.md"
        self.permit = None
        self.path = root / "journal.db"

    @classmethod
    def create(cls, root: Path, base: bytes, evidence: dict) -> "Journal":
        journal = cls(root)
        require(evidence["basis"] == digest(base))
        with journal.target.open("xb") as f:
            f.write(base)
            f.flush()
            os.fsync(f.fileno())
        with closing(sqlite3.connect(journal.path)) as db, db:
            db.execute("PRAGMA synchronous=FULL")
            db.execute(
                "CREATE TABLE events (n INTEGER PRIMARY KEY,payload BLOB,sha TEXT)"
            )
            db.execute("CREATE TABLE head (id INTEGER PRIMARY KEY,n INTEGER,sha TEXT)")
            events = []
            append(
                db,
                events,
                "evaluated",
                dict(
                    evidence,
                    original=identity(journal.target),
                    operation=root.name,
                    path="guide.md",
                    version=2,
                ),
            )
            append(db, events, "selected", evidence["choice"])
        sync_directory(root)
        return journal

    @contextmanager
    def transaction(self) -> Iterator[tuple[sqlite3.Connection, list[dict]]]:
        try:
            with (
                closing(
                    sqlite3.connect(self.path.resolve().as_uri() + "?mode=rw", uri=True)
                ) as db,
                db,
            ):
                db.execute("PRAGMA synchronous=FULL")
                db.execute("BEGIN IMMEDIATE")
                events = []
                for n, payload, sha in db.execute(
                    "SELECT n,payload,sha FROM events ORDER BY n"
                ):
                    require(n == len(events) and digest(payload) == sha)
                    events.append(json.loads(payload))
                historical(events)
                require(
                    db.execute("SELECT n,sha FROM head WHERE id=1").fetchone()
                    == (len(events) - 1, digest(encode(events[-1])))
                )
                require(events[0]["data"]["operation"] == self.root.name)
                yield db, events
        except (sqlite3.Error, ValueError, KeyError, TypeError, OSError) as error:
            raise Hold("cannot verify operation") from error

    def read(self) -> list[dict]:
        with self.transaction() as (_, events):
            return events

    def original(self, evidence: dict) -> bool:
        return (
            identity(self.target) == evidence["original"]
            and digest(self.target.read_bytes()) == evidence["basis"]
        )

    def binding(self, events: list[dict], grant: Grant) -> dict:
        evidence = events[0]["data"]
        require(grant.operation == self.root.name and 1 <= grant.attempt <= 5)
        require(not evidence["prefer"] or grant.winner == evidence["prefer"])
        for item in evidence["attempts"]:
            if item["label"] == grant.winner and item["valid"]:
                return {
                    "operation": grant.operation,
                    "epoch": grant.epoch,
                    "attempt": grant.attempt,
                    "basis": evidence["basis"],
                    "path": evidence["path"],
                    "winner": grant.winner,
                    "patch": item["patch"],
                    "candidate": item["id"],
                }
        raise Hold("no passing candidate")

    def claim(self, grant: Grant) -> None:
        with self.transaction() as (db, events):
            last = events[-1]
            require(last["kind"] in ("selected", "released"))
            require(grant.epoch == (1 if last["kind"] == "selected" else last["data"]))
            require(
                all(
                    e["data"]["attempt"] != grant.attempt
                    for e in events
                    if e["kind"] == "claimed"
                )
            )
            require(self.original(events[0]["data"]))
            append(db, events, "claimed", self.binding(events, grant))

        self.permit = grant

    def dispatch(self, grant: Grant) -> None:
        """Commit before any writer can touch the target."""
        with self.transaction() as (db, events):
            require(self.permit == grant and events[0]["data"]["version"] == 2)
            bound = self.binding(events, grant)
            require(events[-1]["kind"] == "claimed" and events[-1]["data"] == bound)
            require(self.original(events[0]["data"]))
            append(db, events, "dispatched", bound)

    def apply(self, grant: Grant, crash: bool = False) -> None:
        self.dispatch(grant)
        self.write(grant, crash)

    def write(self, grant: Grant, crash: bool = False) -> None:
        with self.transaction() as (db, events):
            require(self.permit == grant)
            self.permit = None
            bound = self.binding(events, grant)
            require(events[-1]["kind"] == "dispatched" and events[-1]["data"] == bound)
            require(self.original(events[0]["data"]))
            patch = self.root / bound["candidate"]
            identity(patch)
            data = patch.read_bytes()
            require(digest(data) == bound["patch"])
            # An exclusive hard link survives rollback and identifies this attempt.
            proof = self.root / f"proof-{grant.attempt}"
            with proof.open("xb") as f:
                f.write(data)
                f.flush()
                os.fsync(f.fileno())
            stage = self.root / f"stage-{grant.attempt}"
            os.link(proof, stage)
            sync_directory(self.root)
            require(self.original(events[0]["data"]))
            os.replace(stage, self.target)
            sync_directory(self.root)
            if crash:
                raise Crash()
            append(db, events, "success", bound)

    def recover(self, crash: bool = False) -> str:
        with self.transaction() as (db, events):
            last = events[-1]
            if last["kind"] not in ("claimed", "dispatched"):
                return last["kind"]
            bound = last["data"]
            proof = self.root / ("proof-" + str(bound["attempt"]))
            ok = (
                (last["kind"] == "dispatched" or events[0]["data"]["version"] == 1)
                and proof.exists()
                and identity(proof) == identity(self.target)
                and digest(self.target.read_bytes()) == bound["patch"]
            )
            result = "success" if ok else "unknown"
            append(db, events, result, bound)
            if crash:
                raise Crash()
            return result

    def release(self, grant: Grant) -> None:
        with self.transaction() as (db, events):
            require(
                events[-1]["kind"] == "unknown"
                and events[-1]["data"] == self.binding(events, grant)
            )
            require(self.original(events[0]["data"]))
            require(not (self.root / f"proof-{grant.attempt}").exists())
            require(
                events[0]["data"]["version"] == 2
                and events[-2]["kind"] == "claimed"
                and events[-2]["data"] == events[-1]["data"]
            )
            append(db, events, "never-dispatched", events[-1]["data"])
            append(db, events, "released", grant.epoch + 1)
