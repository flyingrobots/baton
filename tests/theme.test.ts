import { expect, test } from "bun:test";
import { replayApp, workspace } from "../src/frame";
import { initial, render } from "../src/preview";

test("After Hours covers the frame and help at both sizes", () => {
  expect(workspace.ctx?.theme.theme.name).toBe("After Hours");
  const app = replayApp();
  const [model] = app.init();
  for (const [columns, rows] of [
    [38, 11],
    [120, 40],
  ]) {
    for (const layer of [{}, { helpOpen: true }, { settingsOpen: true }]) {
      const screen = app.view({
        ...model,
        columns,
        rows,
        ...layer,
        pageModels: { replay: { ...model.pageModels.replay, color: true } },
      });
      if (!("cells" in screen)) throw Error("Expected surface");
      expect(screen.get(0, 0).bg).toBe("#16130f");
    }
  }
});

test("waiting has its own coral ink and preserves plain status", () => {
  const state = { ...initial, frame: 1 };
  expect(render(state, 110, 36, true)).toContain("249;127;150m");
  const plain = render(state, 110, 36);
  expect(plain).toContain("WAITING");
  expect(plain).not.toContain("\x1b");
});
