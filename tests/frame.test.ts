import { expect, test } from "bun:test";
import { createFramedApp } from "@flyingrobots/bijou-tui";
import { workspace } from "../src/frame";
import { render, initial } from "../src/preview";

test("commit card identifies the selected task", () => {
  expect(render({ ...initial, index: 2, view: 6 }, 96, 35)).toContain("╭─ Commit · #4");
});

test("frame closes help then details and keeps the replay open", () => {
  const app = createFramedApp(workspace);
  let [model] = app.init();
  function press(key: string) {
    [model] = app.update({ type: "key", key, ctrl: false, alt: false, shift: false }, model);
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
