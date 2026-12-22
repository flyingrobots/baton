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

async function snapshot(extra: string[], env: Record<string, string> = {}) {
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
      ...extra,
    ],
    {
      cwd: root,
      stdout: "pipe",
      stderr: "pipe",
      stdin: "ignore",
      env: { ...process.env, ...env },
    },
  );
  const [stdout, stderr] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  return { code: await child.exited, stdout, stderr };
}

test("a snapshot shows UTC unless --tz local asks for the host's zone", async () => {
  const env = { TZ: "Asia/Kolkata" };
  const utc = await snapshot([], env);
  expect(utc.code).toBe(0);
  expect(utc.stdout).toContain("TZ UTC");
  const local = await snapshot(["--tz", "local"], env);
  expect(local.code).toBe(0);
  expect(local.stdout).toContain("TZ local (GMT+5:30)");
});

test("an unknown --tz value is refused", async () => {
  const bad = await snapshot(["--tz", "mars"]);
  expect(bad.code).toBe(2);
  expect(bad.stderr).toContain("--tz");
});
