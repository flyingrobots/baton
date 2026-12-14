// Seconds from the scheduler interruption. Only CI has measured intervals.
export interface Job {
  id: number;
  name: string;
  pr: number;
  draft: number;
  attempts: { head: string; commit: number; start: number; end: number }[];
  review: number;
  merge: number;
  next: number[];
  writerK: number;
}
export const jobs: Job[] = [
  {
    id: 2,
    name: "Law IV catalog",
    pr: 29,
    draft: 6,
    attempts: [{ head: "4379789", commit: 113, start: 132, end: 144 }],
    review: 363,
    merge: 390,
    next: [5],
    writerK: 381,
  },
  {
    id: 3,
    name: "Project policy",
    pr: 30,
    draft: 12,
    attempts: [{ head: "ee0f4d5", commit: 123, start: 145, end: 149 }],
    review: 365,
    merge: 433,
    next: [6, 16],
    writerK: 431,
  },
  {
    id: 4,
    name: "Architecture facts",
    pr: 31,
    draft: 19,
    attempts: [
      { head: "fa79ba8", commit: 141, start: 165, end: 177 },
      { head: "c390dc9", commit: 277, start: 287, end: 293 },
    ],
    review: 366,
    merge: 465,
    next: [7, 8, 9, 14, 16],
    writerK: 401,
  },
];
export const frames = [135, 200, 285, 350, 380, 412, 450, 465];
export const initial = {
  index: 0,
  view: 1,
  frame: frames.length - 1,
  scenario: "",
  selection: "",
  expanded: false,
  returnView: 1,
  scroll: 0,
};
export type State = typeof initial;
export function navigate(s: State, key: string): State {
  const updated = move(s, key);
  if (updated.index !== s.index) return { ...updated, selection: "" };
  const list = inspect(jobs[updated.index], updated).attempts;
  const i = list.findIndex((a) => a.head === updated.selection);
  if (key === "left" || key === "right") {
    const target = (i < 0 ? list.length - 1 : i) + (key === "left" ? -1 : 1);
    return {
      ...updated,
      scroll: 0,
      selection:
        list[Math.max(0, Math.min(target, list.length - 1))]?.head ?? "",
    };
  }
  return i < 0 ? { ...updated, selection: "" } : updated;
}
function move(s: State, key: string): State {
  const reset = { ...s, scroll: 0 };
  if (/^[1-7]$/.test(key))
    return { ...reset, expanded: false, view: Number(key) };
  switch (key) {
    case "j":
    case "k":
      return { ...reset, index: (s.index + (key === "j" ? 1 : 2)) % 3 };
    case "[":
    case "]":
      return {
        ...reset,
        scenario: "",
        frame: Math.min(
          frames.length - 1,
          Math.max(0, s.frame + (key === "]" ? 1 : -1)),
        ),
      };
    case "w":
      return { ...reset, scenario: "", frame: 0 };
    case "d":
    case "m":
      return { ...reset, scenario: key, frame: 6, index: 2 };
    case "f":
      return { ...reset, scenario: "", frame: initial.frame };
    case "\r":
      if (!s.expanded)
        return { ...reset, returnView: s.view, view: 6, expanded: true };
    case "escape":
      return s.expanded ? { ...reset, view: s.returnView, expanded: false } : s;
    case "pageup":
      return { ...s, scroll: Math.max(0, s.scroll - 3) };
    case "pagedown":
      return { ...s, scroll: s.scroll + 3 };
    default:
      return s;
  }
}
export function inspect(job: Job, state: State) {
  const time = frames[state.frame];
  const attempts = job.attempts.filter((a) => a.commit <= time);
  const head = attempts.at(-1);
  const exception = job.id === 4 ? state.scenario : "";
  const passed = head && head.end <= time;
  const reviewed = time >= job.review && !exception;
  const merged = time >= job.merge;
  const count = merged ? 5 : reviewed ? 4 : passed ? 3 : head ? 2 : 1;
  const status = merged
    ? "✓ MERGED"
    : exception === "m"
      ? "? UNKNOWN"
      : exception === "d"
        ? "! DECISION"
        : reviewed
          ? "Await merge"
          : passed
            ? "Await review"
            : head
              ? "Await CI"
              : "Await commit";
  return {
    job,
    attempts,
    head,
    time,
    exception,
    reviewed,
    merged,
    count,
    status,
  };
}
