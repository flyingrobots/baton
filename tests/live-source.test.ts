import { expect, test } from "bun:test";
import { split } from "../src/live/lines";
import { HistoryTail, type SegmentFiles } from "../src/live/tail";

test("a partial last line waits for its newline", () => {
  const first = split("", '{"a":1}\n{"b"');
  expect(first).toEqual({ lines: ['{"a":1}'], rest: '{"b"' });
  const second = split(first.rest, ":2}\r\n\n");
  expect(second).toEqual({ lines: ['{"b":2}'], rest: "" });
});

class MemoryFiles implements SegmentFiles {
  files = new Map<string, Uint8Array>();
  list() {
    return [...this.files.keys(), "notes.txt"];
  }
  size(name: string) {
    return this.files.get(name)?.length ?? 0;
  }
  read(name: string, from: number, to: number) {
    return (this.files.get(name) ?? new Uint8Array()).subarray(from, to);
  }
  append(name: string, text: string | Uint8Array) {
    const added = typeof text === "string" ? Buffer.from(text) : text;
    const old = this.files.get(name) ?? new Uint8Array();
    this.files.set(name, Buffer.concat([old, added]));
  }
}

test("the tail starts from the last two daily segments", () => {
  const files = new MemoryFiles();
  files.append("2026-12-20.jsonl", "old\n");
  files.append("2026-12-21.jsonl", "yesterday\n");
  files.append("2026-12-22.jsonl", "today\n");
  expect(new HistoryTail(files).poll()).toEqual(["yesterday", "today"]);
});

test("the tail follows growth, partial lines and the next day", () => {
  const files = new MemoryFiles();
  const tail = new HistoryTail(files);
  expect(tail.poll()).toEqual([]);
  files.append("2026-12-22.jsonl", "one\ntw");
  expect(tail.poll()).toEqual(["one"]);
  files.append("2026-12-22.jsonl", "o\n");
  expect(tail.poll()).toEqual(["two"]);
  files.append("2026-12-23.jsonl", "three\n");
  files.append("2026-12-22.jsonl", "late\n");
  expect(tail.poll()).toEqual(["late", "three"]);
  expect(tail.poll()).toEqual([]);
});

test("a character split across two writes stays intact", () => {
  const files = new MemoryFiles();
  const tail = new HistoryTail(files);
  const bytes = Buffer.from("naïve → ok\n");
  files.append("2026-12-22.jsonl", bytes.subarray(0, 3));
  expect(tail.poll()).toEqual([]);
  files.append("2026-12-22.jsonl", bytes.subarray(3));
  expect(tail.poll()).toEqual(["naïve → ok"]);
});

test("a segment that shrinks is read again from its start", () => {
  const files = new MemoryFiles();
  const tail = new HistoryTail(files);
  files.append("2026-12-22.jsonl", "first\n");
  expect(tail.poll()).toEqual(["first"]);
  files.files.set("2026-12-22.jsonl", Buffer.from("new\n"));
  expect(tail.poll()).toEqual(["new"]);
  expect(tail.restarts).toBe(1);
});
