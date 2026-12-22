import { expect, test } from "bun:test";
import { renderLive } from "../src/live/render";
import { localZone } from "../src/live/zone";
import { fixture, fold } from "./live-fixtures";

const AT = 1797909541000;

function swarm() {
  const s = fold(
    [
      ...fixture("history-2026-12-22.jsonl"),
      ...fixture("watch-remote.jsonl"),
      ...fixture("attention.synthetic.jsonl"),
    ],
    "history",
    AT,
  );
  return s;
}

function show(now = AT + 3_000, selected = 0, width = 110, height = 40) {
  return renderLive(swarm(), { now, width, height, color: false, selected });
}

test("the view names its sources and stays read-only", () => {
  const screen = show();
  for (const text of [
    "BATON SWARM",
    "read-only",
    "LIVE",
    "HOSTS",
    "AGENTS",
    "ATTENTION",
    "EVENTS",
  ])
    expect(screen).toContain(text);
  expect(screen).toContain("newest event");
});

test("hosts show state text, memory, load, swap, disk and Docker VM", () => {
  const screen = show();
  const local = screen
    .split("\n")
    .find((l) => l.includes("MacBookPro") && l.includes("OK"))!;
  expect(local).toBeDefined();
  expect(local).toContain("84% PRESSURE");
  expect(local).toMatch(/swap \d+%/);
  expect(local).toMatch(/vm \d+%/);
  expect(screen).toContain("mac-desk");
});

test("agents show task, phase, PR, head and report age", () => {
  const row = show()
    .split("\n")
    .find((l) => l.includes(" w2 "))!;
  for (const text of ["baton#live", "ci", "#33", "deadbee"])
    expect(row).toContain(text);
});

test("the attention inbox lists open items by id with age and overdue marks", () => {
  const screen = show(1797909900000);
  const lines = screen.split("\n");
  const remote = lines.findIndex((l) =>
    l.includes("01MADW7000RRRRRRRRRRRRRRRR:3"),
  );
  const deferred = lines.findIndex((l) =>
    l.includes("01MADW9000BBBBBBBBBBBBBBBB:2"),
  );
  expect(remote).toBeGreaterThan(-1);
  expect(deferred).toBeGreaterThan(remote);
  expect(lines[remote]).toContain("OVERDUE");
  expect(lines[deferred]).toContain("deferred");
  expect(screen).not.toContain("01MADW8000AAAAAAAAAAAAAAAA:2 ");
  expect(screen).toContain("1 acked");
});

test("the selected item shows the exact ack command and nothing runs it", () => {
  const screen = show(1797909900000, 1);
  expect(screen).toContain("crowd-control ack 01MADW9000BBBBBBBBBBBBBBBB:2");
  expect(screen).toContain("Baton does not run it");
});

test("a repaint without new lines ages the view instead of refreshing it", () => {
  const fresh = show(AT + 3_000);
  const later = show(AT + 10 * 60_000);
  expect(fresh).toContain("LIVE");
  expect(later).not.toContain(" LIVE ");
  expect(later).toContain("QUIET");
  expect(later).toMatch(/last line 10m ago/);
});

test("color adds nothing that the plain text does not say", () => {
  const options = { now: AT + 3_000, width: 110, height: 40, selected: 0 };
  const plain = renderLive(swarm(), { ...options, color: false });
  const colored = renderLive(swarm(), { ...options, color: true });
  expect(colored).not.toBe(plain);
  expect(colored.replace(/\x1b\[[0-9;]*m/g, "")).toBe(plain);
  for (const line of plain.split("\n")) expect(line).toBe(line.trimEnd());
});

test("a narrow terminal keeps every line within its width", () => {
  for (const width of [40, 60, 80])
    for (const line of show(AT + 3_000, 0, width, 30).split("\n"))
      expect(line.length).toBeLessThanOrEqual(width);
  expect(show(AT + 3_000, 0, 80, 12).split("\n").length).toBeLessThanOrEqual(
    12,
  );
});

test("a long inbox scrolls to keep the selected item and its command", () => {
  const items = Array.from({ length: 40 }, (_, n) =>
    JSON.stringify({
      event: "attention.item",
      t: AT,
      seq: n + 1,
      run: "01MADW8000AAAAAAAAAAAAAAAA",
      kind: "merge_ready",
      host: "MacBookPro",
      agent: `w${n}`,
      _schema: { id: "crowd-control.attention", version: "1.0.0" },
    }),
  );
  const s = fold([...fixture("watch-remote.jsonl"), ...items], "stdin", AT);
  const screen = renderLive(s, {
    now: AT + 1_000,
    width: 110,
    height: 40,
    color: false,
    selected: 39,
  });
  const id = "01MADW8000AAAAAAAAAAAAAAAA:40";
  expect(screen).toContain(`crowd-control ack ${id}`);
  expect(screen.split("\n").some((l) => l.startsWith(`›${id}`))).toBe(true);
  expect(screen).toContain("above");
  expect(screen.split("\n").length).toBeLessThanOrEqual(40);
});

test("a long inbox leaves room for at least one agent row", () => {
  const items = Array.from({ length: 40 }, (_, n) =>
    JSON.stringify({
      event: "attention.item",
      t: AT,
      seq: n + 1,
      run: "01MADW8000AAAAAAAAAAAAAAAA",
      kind: "blocked",
      host: "MacBookPro",
      _schema: { id: "crowd-control.attention", version: "1.0.0" },
    }),
  );
  const s = fold([...fixture("watch-remote.jsonl"), ...items], "stdin", AT);
  const screen = renderLive(s, {
    now: AT + 1_000,
    width: 110,
    height: 40,
    color: false,
    selected: 0,
  });
  const lines = screen.split("\n");
  expect(lines.some((l) => l.startsWith(" demo "))).toBe(true);
  expect(lines.some((l) => l.startsWith(" w2 "))).toBe(true);
});

const KOLKATA = localZone(() => "Asia/Kolkata");
const strip = (screen: string) =>
  screen.replace(/\d\d:\d\d:\d\dZ?/g, "T").replace(/ · TZ [^\n]*/, "");

test("the header shows the time zone mode, UTC by default", () => {
  expect(show().split("\n")[1]).toContain("TZ UTC");
  const local = renderLive(swarm(), {
    now: AT + 3_000,
    width: 110,
    height: 40,
    color: false,
    selected: 0,
    zone: KOLKATA,
  });
  expect(local.split("\n")[1]).toContain("TZ local (GMT+5:30)");
});

test("local mode shows every clock in the injected zone", () => {
  const options = {
    now: 1797909900000,
    width: 160,
    height: 48,
    color: false,
    selected: 1,
  };
  const utc = renderLive(swarm(), options);
  const local = renderLive(swarm(), { ...options, zone: KOLKATA });
  // The deferred item's until time: 2026-12-22T03:33:20Z.
  expect(utc).toContain("deferred until 03:33:20Z");
  expect(local).toContain("deferred until 09:03:20 ");
  // The header's newest event and the event tail lose the Z suffix.
  // The newest event, 2026-12-22T03:43:20Z, is ahead of this clock.
  expect(utc).toContain("newest event 03:43:20Z, 18m ahead");
  expect(local).toContain("newest event 09:13:20, 18m ahead");
  const behind = { ...options, now: 1797911000000 };
  expect(renderLive(swarm(), behind)).toContain("ago (03:43:20Z)");
  expect(renderLive(swarm(), { ...behind, zone: KOLKATA })).toContain(
    "ago (09:13:20)",
  );
  const events = (s: string) =>
    s
      .split("\n")
      .slice(s.split("\n").findIndex((l) => l.startsWith("EVENTS")) + 1);
  expect(
    events(utc).every((l) => /^ \d\d:\d\d:\d\dZ /.test(l) || !/^ \d/.test(l)),
  ).toBe(true);
  expect(events(local).some((l) => /^ \d\d:\d\d:\d\d /.test(l))).toBe(true);
  expect(events(local).some((l) => /^ \d\d:\d\d:\d\dZ /.test(l))).toBe(false);
});

test("the zone changes clocks only; ages still come from the clock", () => {
  const options = {
    now: 1797909900000,
    width: 160,
    height: 48,
    color: false,
    selected: 0,
  };
  const utc = renderLive(swarm(), options);
  const local = renderLive(swarm(), { ...options, zone: KOLKATA });
  expect(local).not.toBe(utc);
  expect(strip(local)).toBe(strip(utc));
});

test("the key line names the time zone toggle", () => {
  const screen = renderLive(swarm(), {
    now: AT + 3_000,
    width: 110,
    height: 40,
    color: false,
    selected: 0,
    keys: true,
  });
  expect(screen.split("\n").at(-1)).toContain("z UTC/local");
});
