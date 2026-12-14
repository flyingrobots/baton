import type { State } from "./replay";

export function timelineInput(state: State) {
  return { source: "", gantt: { selected: "", intervals: {} } };
}
