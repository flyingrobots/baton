import { spawn } from "node:child_process";

// Run a --follow command in its own process group, so stopping it also
// stops the watchers, SSH sessions and pipelines that the shell started.
export function follow(command: string) {
  const child = spawn("sh", ["-c", command], {
    detached: true,
    stdio: ["ignore", "pipe", "ignore"],
  });
  const stream: AsyncIterable<Uint8Array> = child.stdout;
  return {
    stream,
    stop() {
      if (child.pid === undefined) return;
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        // The group has already exited.
      }
    },
  };
}
