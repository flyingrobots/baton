import { expect, test } from "bun:test";
import { Swarm } from "../src/live/swarm";
import { fixture, fold } from "./live-fixtures";

const AFTER = 1797909541000; // one second after the last watch line

test("the history stream yields hosts, agents and their last reports", () => {
  const swarm = fold(fixture("history-2026-12-22.jsonl"));
  expect(swarm.hosts().map((h) => h.host)).toEqual(["MacBookPro", "mac-desk"]);
  const agents = swarm.agents();
  expect(agents.map((a) => a.agent)).toEqual(["demo", "w2"]);
  const demo = agents[0]!;
  expect(demo).toMatchObject({
    host: "MacBookPro",
    task: "x",
    phase: "green",
    pr: 7,
    head: "abc1234",
    stale: false,
  });
  expect(agents[1]).toMatchObject({ phase: "ci", pr: 33, head: "deadbee" });
});

test("capacity, disk and Docker VM come from their own records", () => {
  const [local, remote] = fold(fixture("watch-remote.jsonl"), "stdin").hosts();
  expect(local!.capacity).toMatchObject({ state: "ok", cpus: 10 });
  expect(local!.disk).toMatchObject({
    state: "pressure",
    usedBasisPoints: 8356,
  });
  expect(local!.docker).toMatchObject({ limit: 4179513344, used: 2998566912 });
  expect(remote!.host).toBe("mac-desk");
  expect(remote!.capacity!.state).toBe("ok");
  expect(remote!.disk!.state).toBe("ok");
  expect(remote!.docker!.containers).toBeGreaterThan(0);
});

test("tight and overloaded states keep their reasons", () => {
  const swarm = fold(fixture("gate-thresholds.jsonl"));
  const host = swarm.hosts()[0]!;
  expect(host.capacity!.state).toBe("overloaded");
  expect(host.capacity!.reasons).toEqual(["cpu.load_at_or_above_overload"]);
  expect(host.trend.map((s) => s.state)).toEqual(["tight", "overloaded"]);
});

test("the same lines from disk and from stdin give the same projection", () => {
  const lines = fixture("history-2026-12-22.jsonl");
  const disk = fold(lines, "history");
  const live = fold(lines, "stdin");
  expect(live.hosts()).toEqual(disk.hosts());
  expect(live.agents()).toEqual(disk.agents());
  expect(live.counts().lines).toBe(disk.counts().lines);
});

test("importing reordered observations twice adds nothing", () => {
  const lines = fixture("history-2026-12-22.jsonl");
  const once = fold(lines);
  const twice = fold([...lines].reverse());
  for (const line of lines) twice.ingest(line, "stdin", 0);
  expect(twice.agents()).toEqual(once.agents());
  expect(twice.hosts()).toEqual(once.hosts());
  expect(twice.counts().duplicates).toBe(lines.length);
});

test("a stale record marks the agent until it reports again", () => {
  const swarm = fold(fixture("watch-stale.jsonl"), "stdin");
  const w3 = swarm.agents().find((a) => a.agent === "w3")!;
  expect(w3.stale).toBe(true);
  // A watcher's sampling time is not agent activity: last_t is.
  expect(w3.lastSeen).toBe(1797909618202);
  const report = JSON.stringify({
    event: "agent.report",
    t: 9_999_999_999_999,
    seq: 2,
    run: "01MADZZZZZZZZZZZZZZZZZZZZZ",
    agent: "w3",
    host: w3.host,
    phase: "done",
    _schema: { id: "crowd-control.agent", version: "1.0.0" },
  });
  swarm.ingest(report, "stdin", 0);
  const after = swarm.agents().find((a) => a.agent === "w3")!;
  expect(after.stale).toBe(false);
  expect(after.phase).toBe("done");
  expect(after.task).toBe("baton#live");
});

test("partial reports fold the same in any arrival order", () => {
  const report = (seq: number, t: number, fields: object) =>
    JSON.stringify({
      event: "agent.report",
      t,
      seq,
      run: `01MADY000${seq}AAAAAAAAAAAAAAAA`,
      agent: "w9",
      host: "MacBookPro",
      ...fields,
      _schema: { id: "crowd-control.agent", version: "1.0.0" },
    });
  const full = report(1, 100, { task: "x#1", phase: "ci", pr: 4, head: "aaa" });
  const partial = report(2, 200, { phase: "done" });
  const forward = fold([full, partial]).agents();
  const backward = fold([partial, full]).agents();
  expect(backward).toEqual(forward);
  expect(forward[0]).toMatchObject({ task: "x#1", phase: "done", pr: 4 });
});

test("a watcher snapshot of older activity never replaces a newer report", () => {
  const line = (seq: number, fields: object) =>
    JSON.stringify({
      seq,
      run: `01MADY100${seq}AAAAAAAAAAAAAAAA`,
      agent: "w9",
      host: "MacBookPro",
      ...fields,
      _schema: { id: "crowd-control.agent", version: "1.0.0" },
    });
  const report = line(1, {
    event: "agent.report",
    t: 200,
    phase: "done",
    head: "new",
  });
  const state = line(2, {
    event: "agent.state",
    t: 300,
    last_t: 100,
    phase: "working",
    head: "old",
    stale: false,
  });
  for (const order of [
    [report, state],
    [state, report],
  ])
    expect(fold(order).agents()[0]).toMatchObject({
      phase: "done",
      head: "new",
      lastSeen: 200,
    });
});

test("an older report never overwrites a newer one", () => {
  const lines = fixture("history-2026-12-22.jsonl");
  const reports = lines.filter((l) => l.includes('"agent.report"'));
  const swarm = fold([...reports].reverse());
  expect(swarm.agents().find((a) => a.agent === "demo")!.phase).toBe("green");
});

test("the inbox orders by run then seq and folds only local marks", () => {
  const swarm = fold(fixture("attention.synthetic.jsonl"));
  const now = 1797909900000;
  const items = swarm.inbox(now);
  expect(items.map((i) => i.id)).toEqual([
    "01MADW7000RRRRRRRRRRRRRRRR:3",
    "01MADW8000AAAAAAAAAAAAAAAA:2",
    "01MADW9000BBBBBBBBBBBBBBBB:2",
  ]);
  const [remote, acked, deferred] = items;
  expect(remote).toMatchObject({ kind: "decision_needed", host: "mac-desk" });
  expect(remote!.overdue).toBe("observed");
  expect(acked!.acked).toBe(true);
  // A forwarded ack is ignored; the local defer is not.
  expect(deferred!.acked).toBe(false);
  expect(deferred!.deferredUntil).toBe(1797910400000);
  expect(swarm.open(now).map((i) => i.id)).toEqual([
    "01MADW7000RRRRRRRRRRRRRRRR:3",
  ]);
});

test("an unacked item older than twenty minutes is overdue by age", () => {
  const swarm = fold(fixture("attention.synthetic.jsonl").slice(0, 2));
  const raised = 1797909600000;
  expect(swarm.inbox(raised + 19 * 60_000)[0]!.overdue).toBe("no");
  expect(swarm.inbox(raised + 20 * 60_000)[0]!.overdue).toBe("derived");
});

test("a line that is not JSON is kept as evidence, not dropped", () => {
  const swarm = fold([...fixture("gate-thresholds.jsonl"), "{not json"]);
  expect(swarm.counts().malformed).toBe(1);
  expect(swarm.tail(5)[0]!.text).toContain("malformed");
});

test("history.line keeps the inner tool's event in the tail", () => {
  const inner = {
    event: "end",
    t: 1,
    seq: 3,
    run: "01MADX0000GGGGGGGGGGGGGGGG",
    status: 0,
  };
  const swarm = fold([
    JSON.stringify({
      event: "history.line",
      t: 2,
      seq: 5,
      run: "01MADX1000HHHHHHHHHHHHHHHH",
      host: "mac-desk",
      line: { ...inner, tool: "axio" },
      _schema: { id: "crowd-control.history", version: "1.0.0" },
    }),
  ]);
  expect(swarm.tail(1)[0]!.text).toContain("axio end");
});

test("lines read back from disk at start never make the view live", () => {
  const swarm = new Swarm();
  for (const line of fixture("watch-remote.jsonl"))
    swarm.ingest(line, "history");
  expect(swarm.freshness(AFTER)).toMatchObject({
    state: "backfill",
    sinceEvent: 78,
  });
  expect(swarm.freshness(AFTER).sinceLine).toBeUndefined();
  swarm.ingest(fixture("gate-thresholds.jsonl")[1]!, "history", AFTER + 10);
  expect(swarm.freshness(AFTER + 20)).toMatchObject({
    state: "live",
    sinceLine: 10,
  });
});

test("freshness ages from receipt time, never from redraws", () => {
  const swarm = fold(fixture("watch-remote.jsonl"), "stdin", AFTER);
  expect(swarm.freshness(AFTER + 5_000)).toMatchObject({
    state: "live",
    sinceLine: 5_000,
  });
  expect(swarm.freshness(AFTER + 5_000).sinceEvent).toBe(5_000 + 78);
  expect(swarm.freshness(AFTER + 600_000).state).toBe("quiet");
  swarm.end("stdin", AFTER + 1_000);
  expect(swarm.freshness(AFTER + 2_000).state).toBe("ended");
});
