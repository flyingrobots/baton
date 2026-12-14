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
    "Review",
    "Merge",
    "No action",
  ])
    expect(final).toContain(item);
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

test("follow architecture facts across six distinct views", () => {
  for (const [index, view] of [
    "Overview",
    "Plan",
    "Tasks",
    "Execution",
    "Timeline",
    "Evidence",
  ].entries()) {
    const screen = show("jj" + (index + 1));
    expect(screen).toContain("#4 Architecture facts");
    expect(screen).toContain(view);
  }
  expect(show("jj6")).toContain("fa79ba8");
  expect(show("jj6")).toContain("c390dc9");
  expect(show("jj5")).toContain("partial");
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

test("wide overview pairs each linked task with time and usage", () => {
  const screen = show("", 130, 31);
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
  expect(show("w", 130, 31)).not.toContain("772k");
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
