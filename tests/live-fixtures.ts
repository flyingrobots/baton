import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Swarm } from "../src/live/swarm";

// Fixtures are real crowd-control output captured on 2026-12-22 with a
// scratch PARLEY_VOUS_HISTORY, with home paths replaced by "~". The
// attention fixture is synthetic: the installed crowd-control has no
// attention commands yet, so its lines follow the record shapes in
// crowd-control's inbox.rs.
export function fixture(name: string) {
  return readFileSync(join(import.meta.dir, "fixtures", "live", name), "utf8")
    .split("\n")
    .filter((line) => line.length > 0);
}

export function fold(lines: string[], source = "history", at = 0) {
  const swarm = new Swarm();
  for (const line of lines) swarm.ingest(line, source, at);
  return swarm;
}
