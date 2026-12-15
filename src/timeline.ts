import { palette } from "./theme";
import { inspect, jobs, type State } from "./replay";

function stamp(seconds: number) {
  return new Date(Date.UTC(2026, 11, 14, 18, 23, 38 + seconds))
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
}

// Supply no inferred ends. A start with no observed finish is a point.
export function timelineInput(state: State) {
  const lines = ["gantt", "dateFormat YYYY-MM-DD HH:mm:ss"];
  const intervals: Record<
    string,
    { lane: string; phase: string; color: string; laneColor: string }
  > = {};
  let selected = "";
  for (const [index, job] of jobs.entries()) {
    const { attempts, head, time, reviewed, merged } = inspect(job, state);
    const lane = "#" + job.id + " " + job.name;
    function record(id: string, phase: string, start: number, end?: number) {
      if (start > time) return;
      const duration = end !== undefined && end <= time ? end - start : 0;
      lines.push(
        `${phase} :${duration ? "" : "milestone, "}${id}, ${stamp(start)}, ${duration}s`,
      );
      intervals[id] = {
        lane,
        phase,
        laneColor: index === state.index ? palette.teal : palette.ivory,
        color:
          phase === "Draft"
            ? palette.teal
            : phase.startsWith("CI")
              ? palette.amber
              : phase === "Review"
                ? palette.purple
                : phase === "Merged"
                  ? palette.green
                  : palette.blue,
      };
    }
    record("draft" + job.id, "Draft", job.draft, attempts[0]?.commit);
    for (const [i, a] of attempts.entries()) {
      record("commit_" + a.head, "Commit " + a.head, a.commit);
      record("ci" + job.id + "_" + (i + 1), "CI " + (i + 1), a.start, a.end);
    }
    if (reviewed) record("review" + job.id, "Review", job.review);
    if (merged) record("merge" + job.id, "Merged", job.merge);
    if (index === state.index) {
      const focus = attempts.find((a) => a.head === state.selection) ?? head;
      selected = focus ? "commit_" + focus.head : "draft" + job.id;
    }
  }
  return { source: lines.join("\n"), gantt: { selected, intervals } };
}
