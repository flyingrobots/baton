import { run } from "@flyingrobots/bijou-tui";
import { workspace, replayApp } from "./frame";
import { initial, render } from "./preview";

if (
  !process.stdin.isTTY ||
  !process.stdout.isTTY ||
  process.argv.includes("--human")
) {
  console.log(render(initial, process.stdout.columns || 100, 40));
} else {
  await run(replayApp(), { ctx: workspace.ctx, mouse: true });
}
