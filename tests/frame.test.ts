import { stripAnsi, surfaceToString } from "@flyingrobots/bijou";
import { expect, test } from "bun:test";
import { replayApp } from "../src/frame";
import { render, initial } from "../src/preview";

test("commit card identifies the selected task", () => {
  expect(render({ ...initial, index: 2, view: 6 }, 96, 35)).toContain(
    "╭─ Commit · #4",
  );
});

test("frame closes help then details and keeps the replay open", () => {
  const app = replayApp();
  let [model] = app.init();
  function press(key: string) {
    const [next, commands] = app.update(
      { type: "key", key, ctrl: false, alt: false, shift: false },
      model,
    );
    model = next;
    for (const command of commands) {
      const event = Reflect.apply(command, undefined, []);
      if (event?.pageId) [model] = app.update(event, model);
    }
    return model.pageModels.replay;
  }
  expect(press("enter").expanded).toBe(true);
  press("?");
  expect(model.helpOpen).toBe(true);
  expect(press("escape").expanded).toBe(true);
  expect(model.helpOpen).toBe(false);
  expect(press("escape").expanded).toBe(false);
  press("escape");
  expect(model.quitConfirmOpen).toBe(false);
  expect(press("[").frame).toBe(initial.frame - 1);
  press("f2");
  expect(model.settingsOpen).toBe(true);
});

import { viewport } from "../src/preview";
import { workspace } from "../src/frame";
test("compact simulation keeps mode and view", () => {
  const text = viewport(
    { ...initial, scenario: "d", view: 6, frame: 6, index: 2 },
    37,
    9,
    false,
    true,
  ).text;
  expect(text).toContain("SIMULATION");
  expect(text).toContain("Evidence");
});
test("workspace help only describes effective controls", () => {
  const app = replayApp();
  const [m] = app.init();
  const surface = app.view({ ...m, columns: 100, rows: 80, helpOpen: true });
  if (!("cells" in surface)) throw Error("expected surface");
  const text = stripAnsi(surfaceToString(surface, workspace.ctx!.style));
  expect(text).toContain("Earlier frame");
  expect(text).not.toContain("Previous tab");
});

test("help scrolls to the last replay key and back without overshooting", () => {
  const app = replayApp();
  const [m] = app.init();
  let model = { ...m, columns: 38, rows: 11, helpOpen: true };
  function read(key: string) {
    [model] = app.update(
      { type: "key", key, ctrl: false, alt: false, shift: false },
      model,
    );
    const surface = app.view(model);
    if (!("cells" in surface)) throw Error("expected surface");
    return stripAnsi(surfaceToString(surface, workspace.ctx!.style));
  }
  for (let i = 0; i < 30; i++) read("down");
  expect(read("down")).toContain("Evidence");
  expect(read("up")).not.toContain("Evidence");
  expect(read("pageup")).toContain("Previous commit");
});

test("transient tiny resizes never draw negative-width progress", () => {
  for (let columns = 1; columns < 37; columns++)
    expect(() =>
      viewport({ ...initial, frame: 0 }, columns, 6, true, true),
    ).not.toThrow();
});
