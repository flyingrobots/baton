import { expect, test } from "bun:test";
import { moveSelection } from "../src/live/selection";

test("j and k move through the listed items and stop at the ends", () => {
  expect(moveSelection(0, "j", 3)).toBe(1);
  expect(moveSelection(1, "down", 3)).toBe(2);
  expect(moveSelection(2, "j", 3)).toBe(2);
  expect(moveSelection(2, "k", 3)).toBe(1);
  expect(moveSelection(0, "up", 3)).toBe(0);
  expect(moveSelection(4, "x", 3)).toBe(2);
});

test("an empty inbox keeps the selection at the first row", () => {
  expect(moveSelection(0, "j", 0)).toBe(0);
  expect(moveSelection(2, "k", 0)).toBe(0);
});
