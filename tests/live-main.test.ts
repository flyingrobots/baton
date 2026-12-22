import { expect, test } from "bun:test";
import { join } from "node:path";

const root = join(import.meta.dir, "..");

test("a snapshot reads each --follow command to its end", async () => {
  const fixture = join("tests", "fixtures", "live", "watch-remote.jsonl");
  const child = Bun.spawn(
    [
      "bun",
      "src/live/main.ts",
      "--human",
      "--no-history",
      "--no-stdin",
      "--follow",
      `cat ${fixture}`,
    ],
    { cwd: root, stdout: "pipe", stderr: "pipe", stdin: "ignore" },
  );
  const output = await new Response(child.stdout).text();
  expect(await child.exited).toBe(0);
  expect(output).toContain("20 lines");
  expect(output).toContain("mac-desk");
  expect(output).toContain("BACKFILL");
});
