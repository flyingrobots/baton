import { expect, test } from "bun:test";
import { follow } from "../src/live/follow";
import { split } from "../src/live/lines";

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

test("stopping a follow command also stops what it started", async () => {
  const child = follow("sleep 30 & echo $!; wait");
  let text = "";
  const decoder = new TextDecoder();
  for await (const chunk of child.stream) {
    text += decoder.decode(chunk, { stream: true });
    if (text.includes("\n")) break;
  }
  const pid = Number(split("", text).lines[0]);
  expect(alive(pid)).toBe(true);
  child.stop();
  for (let i = 0; i < 50 && alive(pid); i++) await Bun.sleep(20);
  expect(alive(pid)).toBe(false);
});
