import { emitKeypressEvents, type Key } from "node:readline";
import { initial, navigate, render, viewport } from "./preview";
const { stdin, stdout } = process;
let state = initial;
if (!stdin.isTTY || !stdout.isTTY || process.argv.includes("--human")) {
  console.log(render(state, stdout.columns || 100, 40));
} else {
  const draw = () => {
    const screen = viewport(
      state,
      stdout.columns,
      stdout.rows,
      process.env.NO_COLOR === undefined,
    );
    state = { ...state, scroll: screen.scroll };
    stdout.write(
      "\x1b[H" + screen.text.split("\n").join("\x1b[K\r\n") + "\x1b[K\x1b[J",
    );
  };
  const stop = () => {
    stdin.setRawMode(false);
    stdout.write("\x1b[?25h\x1b[?1049l");
  };
  process.once("exit", stop);
  for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"] as const)
    process.once(signal, () => process.exit());
  emitKeypressEvents(stdin);
  stdin.setRawMode(true);
  stdin.on("keypress", (text: string, key: Key) => {
    if (text === "q" || (key.ctrl && key.name === "c") || key.name === "escape")
      process.exit();
    const aliases: Record<string, string> = {
      left: "left",
      right: "right",
      up: "k",
      down: "j",
      pageup: "pageup",
      pagedown: "pagedown",
      return: "\r",
    };
    state = navigate(state, aliases[key.name ?? ""] ?? text);
    draw();
  });
  stdout.on("resize", draw);
  stdout.write("\x1b[?1049h\x1b[?25l");
  draw();
}
