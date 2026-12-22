import { closeSync, openSync, readdirSync, readSync, statSync } from "node:fs";
import { join } from "node:path";
import { split } from "./lines";

// The Parley-vous history directory holds daily segments named
// YYYY-MM-DD.jsonl (UTC). Names sort in date order.
const SEGMENT = /^\d{4}-\d{2}-\d{2}\.jsonl$/;

export type SegmentFiles = {
  list(): string[];
  size(name: string): number;
  read(name: string, from: number, to: number): Uint8Array;
};

type Cursor = { offset: number; rest: string; decoder: TextDecoder };

// Follow the newest segments of a history directory. The first poll reads
// the last `start` segments in full; later polls read appended bytes and
// any newer segment. A line still being written waits for its newline.
export class HistoryTail {
  private cursors = new Map<string, Cursor>();
  private started = false;
  restarts = 0;

  constructor(
    private files: SegmentFiles,
    private start = 2,
  ) {}

  poll(): string[] {
    const names = this.files
      .list()
      .filter((name) => SEGMENT.test(name))
      .sort();
    if (!this.started) {
      this.started = true;
      for (const name of names.slice(-this.start)) this.track(name);
    } else {
      const newest = [...this.cursors.keys()].sort().at(-1);
      for (const name of names)
        if (newest === undefined || name > newest) this.track(name);
    }
    const lines: string[] = [];
    for (const name of [...this.cursors.keys()].sort())
      lines.push(...this.advance(name));
    return lines;
  }

  private track(name: string) {
    this.cursors.set(name, this.fresh());
  }

  private fresh(): Cursor {
    return { offset: 0, rest: "", decoder: new TextDecoder() };
  }

  private advance(name: string) {
    let cursor = this.cursors.get(name)!;
    const size = this.files.size(name);
    if (size < cursor.offset) {
      this.restarts++;
      cursor = this.fresh();
      this.cursors.set(name, cursor);
    }
    if (size === cursor.offset) return [];
    const bytes = this.files.read(name, cursor.offset, size);
    cursor.offset += bytes.length;
    const text = cursor.decoder.decode(bytes, { stream: true });
    const { lines, rest } = split(cursor.rest, text);
    cursor.rest = rest;
    return lines;
  }
}

// The history directory on disk.
export function directoryFiles(dir: string): SegmentFiles {
  return {
    list: () => {
      try {
        return readdirSync(dir);
      } catch {
        return [];
      }
    },
    size: (name) => {
      try {
        return statSync(join(dir, name)).size;
      } catch {
        return 0;
      }
    },
    read: (name, from, to) => {
      const buffer = new Uint8Array(to - from);
      const fd = openSync(join(dir, name), "r");
      try {
        const n = readSync(fd, buffer, 0, buffer.length, from);
        return buffer.subarray(0, n);
      } finally {
        closeSync(fd);
      }
    },
  };
}
