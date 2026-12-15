import { expect, test } from "bun:test";
import { stripAnsi, surfaceToString } from "@flyingrobots/bijou";
import { replayApp, workspace } from "../src/frame";
import { initial, navigate, render, viewport } from "../src/preview";
import { frames } from "../src/replay";
import { timelineInput } from "../src/timeline";

test("overview separates next action from charts and inspection", () => {
  for (const key of ["d", "w", "f"]) {
    const screen = render(navigate(initial, key), 132, 40);
    expect(screen).toContain("Next");
    expect(screen).toContain("Intervention");
    for (const detail of [
      "╭─ Commit",
      "Draft → commit",
      "Pooled reviews",
      "Author:",
    ])
      expect(screen).not.toContain(detail);
  }
});

test("wheel scrolls one line and reverses immediately at the lower bound", () => {
  const app = replayApp();
  const [m] = app.init();
  let model: typeof m = {
    ...m,
    columns: 38,
    rows: 11,
    pageModels: {
      ...m.pageModels,
      replay: { ...m.pageModels.replay, view: 6, index: 2 },
    },
  };
  function wheel(action: "scroll-down" | "scroll-up") {
    [model] = app.update(
      {
        type: "mouse",
        action,
        col: 3,
        row: 4,
        button: "none",
        alt: false,
        ctrl: false,
        shift: false,
      },
      model,
    );
    return viewport(model.pageModels.replay, 37, 9, false, true).text;
  }
  expect(wheel("scroll-down")).toMatch(/↑.*2–\d+\/\d+.*↓/);
  for (let n = 0; n < 100; n++) wheel("scroll-down");
  const end = wheel("scroll-down");
  expect(end).toContain("↑");
  expect(wheel("scroll-up")).not.toEqual(end);
});

test("Enter and Escape return to the selected revision after resizing and paging", () => {
  const old = navigate([..."jj5"].reduce(navigate, initial), "left");
  const open = navigate(old, "\r");
  expect(open.view).toBe(6);
  expect(render(open, 38, 11)).toContain("PgDn");
  const page = navigate(open, "pagedown");
  expect(render(page, 38, 11)).toContain("PgUp");
  const back = navigate(page, "escape");
  expect(back.view).toBe(5);
  expect(render(navigate(back, "6"), 132, 40)).toContain("commit fa79ba8");
});

test("Gantt turns open spans into milestones and never leaks later attempts", () => {
  const waiting = timelineInput({ ...initial, frame: 0 });
  expect(waiting.source).toContain("milestone, ci2_1, 2026-12-14 18:25:50, 0s");
  expect(waiting.source).toContain(
    "milestone, draft4, 2026-12-14 18:23:57, 0s",
  );
  expect(waiting.source).not.toMatch(/fa79ba8|c390dc9|12s|Review|Merge/);
  const finished = timelineInput({
    ...initial,
    index: 2,
    selection: "fa79ba8",
  });
  expect(finished.source).toContain("ci4_2, 2026-12-14 18:28:25, 6s");
  expect(finished.source).toContain("draft4, 2026-12-14 18:23:57, 122s");
  expect(finished.gantt.selected).toBe("commit_fa79ba8");
  expect(finished.gantt.intervals).toMatchObject({
    ci4_2: { lane: "#4 Architecture facts", phase: "CI 2" },
  });
  expect(
    timelineInput({ ...initial, frame: 6, scenario: "m" }).source,
  ).not.toContain("review4");
});

test("only writers split by task and token amounts disappear on rewind", () => {
  const final = render({ ...initial, view: 7 }, 120, 42);
  for (const label of [
    "~1,985k",
    "Writers",
    "~1,213k",
    "61.1%",
    "Pooled reviews",
    "~772k",
    "#2",
    "~381k",
    "#3",
    "~431k",
    "#4",
    "~401k",
    "Other usage unknown",
  ])
    expect(final).toContain(label);
  expect(final.match(/Pooled reviews/g)).toHaveLength(1);
  for (const frame of frames.keys()) {
    if (frame === initial.frame) continue;
    const screen = render({ ...initial, view: 7, frame }, 120, 42);
    expect(screen).toContain("Only final totals");
    expect(screen).not.toMatch(/\d+k/);
  }
});

test("Timeline groups observed spans on the Bijou UTC axis", () => {
  const screen = render(navigate(initial, "5"), 150, 35);
  expect(screen).toContain("18:23:44");
  expect(screen).toContain("Draft 107s");
  expect(screen).toContain("◆");
  expect(screen).toContain("18:31:23");
});

test("compact evidence keeps the full PR address", () => {
  const text = render(navigate(initial, "6"), 38, 80);
  expect(text.replace(/\s/g, "")).toContain(
    "https://github.com/flyingrobots/hexagon/pull/29",
  );
});

test("monochrome markers distinguish pending spans and completed events", () => {
  const early = render({ ...initial, view: 5, frame: 0 }, 100, 30);
  expect(early).toMatch(/#4 Architecture facts .*○/);
  expect(early).toMatch(/Draft 107s.*▣.*◷/);
  expect(early).not.toMatch(/Draft 107s.*◆/);
  const chart = render(navigate(initial, "5"), 120, 32);
  expect(chart).toMatch(/Draft 107s.*▣.*●.*◆/);
  expect(chart).toContain("● Review");
});

test("paging reaches the last evidence line at the framed footer breakpoint", () => {
  const app = replayApp();
  const [m] = app.init();
  const replay = { ...m.pageModels.replay, view: 6, scroll: 0 };
  let model: typeof m = {
    ...m,
    columns: 96,
    rows: 21,
    pageModels: { ...m.pageModels, replay },
  };
  for (let i = 0; i < 10; i++) {
    [model] = app.update(
      { type: "key", key: "pagedown", ctrl: false, alt: false, shift: false },
      model,
    );
  }
  function screen() {
    const surface = app.view(model);
    if (!("cells" in surface)) throw Error("expected surface");
    return stripAnsi(surfaceToString(surface, workspace.ctx!.style));
  }
  expect(screen()).toContain("Supervisor remained running");
  [model] = app.update(
    {
      type: "mouse",
      action: "scroll-up",
      col: 3,
      row: 4,
      button: "none",
      alt: false,
      ctrl: false,
      shift: false,
    },
    model,
  );
  expect(screen()).not.toContain("Supervisor remained running");
});

test("short summaries keep worker uncertainty visible while scrolling", () => {
  for (const key of ["w", "d", "m"]) {
    const state = navigate(initial, key);
    for (const rows of [11, 15]) {
      for (const scroll of [0, 100]) {
        const output = render({ ...state, scroll }, 38, rows);
        expect(output).toContain("Workers unknown");
        expect(output).toContain("q quit");
      }
    }
  }
});
