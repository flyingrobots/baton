import { expect, test } from "bun:test";
import { initial, navigate, render } from "../src/preview";

function show(keys = "", width = 96, height = 30) {
  return render([...keys].reduce(navigate, initial), width, height);
}

test("only three observed merges complete the operation", () => {
  const final = show();
  for (const item of [
    "REPLAY",
    "COMPLETE",
    "3/3 merged",
    "100%",
    "07:45",

    "No action",
  ])
    expect(final).toContain(item);
  expect(show("4")).toContain("Review");
  expect(show("4")).toContain("Merge");
  expect(show("[")).toContain("2/3 merged");
  expect(show("[")).not.toContain("COMPLETE");
});

test("a quiet wait has a subject and a next step", () => {
  expect(show("w")).toContain("WAITING");
  expect(show("w")).toContain("CI");
  expect(show("w")).not.toContain("LIVE");
});

test("missing evidence and decisions remain explicit simulations", () => {
  for (const key of ["m", "d"]) {
    expect(show(key)).toContain("SIMULATION");
    expect(show(key)).not.toContain("COMPLETE");
  }
  expect(show("m")).toContain("UNKNOWN");
  expect(show("d")).toContain("DECISION");
  expect(show("d\r")).toContain("DECISION");
});

test("follow architecture facts across seven distinct views", () => {
  for (const [index, view] of [
    "Overview",
    "Plan",
    "Tasks",
    "Execution",
    "Timeline",
    "Evidence",
    "Tokens",
  ].entries()) {
    const screen = show("jj" + (index + 1));
    expect(screen).toContain("#4 Architecture facts");
    expect(screen).toContain(view);
  }
  expect(show("jj6")).toContain("fa79ba8");
  expect(show("jj6")).toContain("c390dc9");
  expect(show("jj7")).toContain("partial");
  expect(show("jjw6")).not.toContain("c390dc9");
});

test("small terminals keep the outcome and respect both dimensions", () => {
  for (const key of ["", "w", "m", "d", "jj6", "5"]) {
    const lines = show(key, 38, 14).split("\n");
    expect(lines.length).toBeLessThanOrEqual(14);
    for (const line of lines)
      expect(Bun.stringWidth(line)).toBeLessThanOrEqual(38);
    expect(lines.join(" ")).toContain("merged");
  }
});

test("every attempt remains reachable in a short evidence pane", () => {
  for (const height of [11, 12, 14, 24]) {
    let state = [..."jj6"].reduce(navigate, initial);
    const screens = [];
    for (let i = 0; i < 20; i++) {
      screens.push(render(state, 38, height));
      state = navigate(state, "pagedown");
    }
    for (const event of ["fa79ba8", "c390dc9", "04:53", "Merge confirmed"])
      expect(screens.join("\n")).toContain(event);
  }
});

test("dedicated views retain timing and usage", () => {
  const screen = show("5", 130, 31) + show("7", 130, 31);
  for (const label of [
    "Draft → commit",
    "Docs CI",
    "Review",
    "Merged",
    "Writer",
    "Pooled reviews",
    "partial",
    "07:45",
  ])
    expect(screen).toContain(label);
  expect(screen).not.toContain("████████");
  expect(render(initial, 130, 31, true)).toContain("\x1b[38;2;");
  expect(show("w7", 130, 31)).not.toContain("772k");
});

test("monochrome intervals and compact simulation clocks stay legible", () => {
  for (const w of [38, 80, 130]) {
    expect(show("m", w)).toContain("07:30");
    const plain = show("5", w);
    expect(plain).toContain("▄ Draft");
    expect(plain).toContain("▀ Docs CI");
    expect(show("[", w)).toContain("┄");
  }
});

test("inspect both revisions without advancing or retaining future selection", () => {
  const current = [..."jj6"].reduce(navigate, initial);
  const old = navigate(current, "left");
  expect(old.frame).toBe(current.frame);
  expect(render(old, 124, 40)).toContain("commit fa79ba8");
  expect(render(navigate(old, "right"), 124, 40)).toContain("commit c390dc9");
  expect(show("jj6[[[[[[", 124, 40)).not.toContain("c390dc9");
  expect(show("jj6[[[[[[", 124, 40)).toContain("commit fa79ba8");
  expect(show("jj6w", 124, 40)).not.toContain("fa79ba8");
});
test("review evidence is bound to the recorded head and time", () => {
  const at = (n: number) => show("jj6" + "[".repeat(n), 128, 46);
  expect(at(5)).toContain("fa79ba8");
  expect(at(5)).not.toContain("CodeRabbit");
  expect(at(4)).toContain("no verdict");
  expect(at(5)).not.toContain("READY");
  expect(at(3)).toContain("READY");
  expect(at(3)).not.toContain("Codex · completed, no code findings");
  expect(at(2)).toContain("Codex · completed, no code findings");
  expect(at(0)).toContain("counterexample");
});
test("observed usage is final only", () => {
  for (const word of [
    "Pilot 4",
    "1,985k",
    "19.2%",
    "21.7%",
    "20.2%",
    "38.9%",
    "includes cached input",
  ])
    expect(show("7", 130, 34)).toContain(word);
  expect(show("7[", 130, 34)).not.toContain("1,985k");
});
test("changing a future attempt cannot affect any earlier view", async () => {
  const { jobs } = await import("../src/replay");
  const future = jobs[2].attempts[1];
  const screens = () =>
    [..."1234567"].map((v) => show("jj6[[[[[[" + v, 130, 45));
  const before = screens();
  const copy = { ...future };
  try {
    Object.assign(future, { head: "future!", start: 401, end: 404 });
    expect(screens()).toEqual(before);
  } finally {
    Object.assign(future, copy);
  }
});
test("minimum size can page through repair and follow task changes", () => {
  let state = [..."jj\r"].reduce(navigate, initial);
  let output = "";
  for (let i = 0; i < 60; i++) {
    output += render(state, 38, 11) + "\n";
    state = navigate(state, "pagedown");
  }
  expect(output).toContain("counterexample");
  expect(output).toContain("c390dc9");
  expect(render(navigate(state, "k"), 38, 11)).toContain("#3 Project policy");
});
test("expanded details track task selection and CI follows the observed frame", () => {
  expect(show("\rj", 120, 44)).toContain("commit ee0f4d5");
  expect(show("\rj", 120, 44)).not.toContain("4379789");
  expect(show("jj5", 120, 44)).toContain("00:06");
  expect(show("jjw5", 120, 44)).not.toContain("00:06");
});

test("80-column checkpoints retain the merge time", () => {
  expect(show("jj5", 80, 30)).toContain("Merged at 07:45");
});

test("the narrow color key matches the aligned CI interval", () => {
  const lines = render({ ...initial, view: 5 }, 38, 30, true).split("\n");
  const amber = "\x1b[38;2;250;181;101m▄";
  expect(lines.some((line) => line.includes(amber + " Docs CI"))).toBe(true);
  expect(
    lines.some((line) => line.includes("#2") && line.includes(amber)),
  ).toBe(true);
});

test("commit card preserves git log medium metadata and message indentation", () => {
  const lines = show("j6", 120, 48)
    .split("\n")
    .filter((line) => line.startsWith("│ "))
    .map((line) => line.slice(2, -1).trimEnd());
  expect(lines.slice(0, 5)).toEqual([
    "commit ee0f4d5494cbc24ea3271bb74d1a6087a4a53afb",
    "Author: James Ross <james@flyingrobots.dev>",
    "Date:   Mon Dec 14 10:25:41 2026 -0800",
    "",
    "    docs: define the version 1 HEXAGON project policy",
  ]);
  expect(lines).toContain("    Agent-Tool: Codex");
  expect(lines.join(" ")).toContain("Document direct import restrictions");
});
