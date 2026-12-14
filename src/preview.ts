import {
  stepper,
  progressBar,
  stripAnsi,
  clipToWidth,
  hyperlink,
} from "@flyingrobots/bijou";
import { createNodeContext } from "@flyingrobots/bijou-node";
import { jobs, inspect, type State } from "./replay";
export { initial, navigate } from "./replay";
const ctx = { ...createNodeContext(), mode: "static" as const };
const views = [
  "Overview",
  "Plan",
  "Tasks",
  "Execution",
  "Timeline",
  "Evidence",
];
const clock = (seconds: number) =>
  new Date(seconds * 1000).toISOString().slice(14, 19);
const url = (pr: number) =>
  "https://github.com/flyingrobots/hexagon/pull/" + pr;
const green = 82,
  amber = 215,
  blue = 81,
  muted = 246;

export function render(s: State, columns: number, rows: number, color = false) {
  return viewport(s, columns, rows, color).text;
}

export function viewport(
  s: State,
  columns: number,
  rows: number,
  color = false,
) {
  if (columns < 38 || rows < 11)
    return {
      scroll: 0,
      text: clipToWidth("Resize to 38 × 11", Math.max(1, columns - 1)),
    };
  const width = Math.max(1, columns - 1);
  const small = width < 65;
  const paint = (tone: number, label: string) =>
    color ? "\x1b[38;5;" + tone + "m" + label + "\x1b[0m" : label;
  const bar = (value: number, n: number, tone: number) => {
    const filled = Math.round((n * value) / 100);
    const solid = stripAnsi(
      progressBar(100, { ctx, width: Math.max(1, filled), showPercent: false }),
    );
    return (
      paint(tone, solid.slice(0, filled)) + paint(muted, "─".repeat(n - filled))
    );
  };
  const items = jobs.map((job) => inspect(job, s));
  const { job, attempts, head, time, exception, reviewed, merged, count } =
    items[s.index];
  const total = items.filter((i) => i.merged).length;
  const done = total === jobs.length;
  const tone = done ? green : s.scenario ? amber : blue;
  const pct = Math.round((100 * total) / jobs.length);
  const state = done
    ? "✓ COMPLETE"
    : s.scenario === "d"
      ? "! DECISION"
      : s.scenario === "m"
        ? "? UNKNOWN"
        : "◷ WAITING";
  const next = done
    ? "No action needed"
    : s.scenario === "d"
      ? "Decide whether to retry #4"
      : s.scenario === "m"
        ? "Recheck #4 review evidence"
        : items.find((i) => !i.merged)!.status +
          " for #" +
          items.find((i) => !i.merged)!.job.id;
  const summary = [
    paint(
      blue,
      small ? "BATON / HEXAGON · P4" : "BATON   /   HEXAGON   ·   Pilot 4",
    ) +
      "   " +
      clock(time),
    (s.scenario ? "SIMULATION" : "REPLAY") + " · Ship 3 contracts",
    paint(tone, state + "   " + total + "/3 merged   " + pct + "%"),
    bar(pct, width, tone),
    paint(tone, next),
    "Workers ?  ·  " +
      (s.scenario === "d"
        ? "1 decision"
        : s.scenario === "m"
          ? "Needs verification"
          : "No request recorded"),
    "",
    small
      ? s.view + " / 6   " + views[s.view - 1]
      : views
          .map((v, i) =>
            paint(s.view === i + 1 ? blue : muted, i + 1 + " " + v),
          )
          .join("  "),
  ];
  const body: string[] = [];
  const add = (...lines: string[]) => body.push(...lines);
  const selected = "#" + job.id + " " + job.name;
  const link = (pr: number) =>
    color
      ? hyperlink("PR #" + pr, url(pr), { ctx, fallback: "text" })
      : "PR #" + pr;
  const title = paint(blue, "› " + selected) + "  " + link(job.pr);
  const checkpoints = ["Draft", "Commit", "CI", "Review", "Merge"];
  const steps = stripAnsi(
    stepper(
      checkpoints.map((label) => ({ label })),
      { ctx, current: count },
    ),
  );
  const detail = () =>
    add(
      title,
      paint(
        merged ? green : blue,
        small ? count + "/5 checkpoints · " + items[s.index].status : steps,
      ),
    );
  const taskRows = () =>
    items.forEach((item, i) => {
      const name =
        (i === s.index ? "› " : "  ") +
        "#" +
        item.job.id +
        " " +
        item.job.name.padEnd(18);
      const status = paint(
        item.merged ? green : item.exception ? amber : blue,
        item.status,
      );
      const line = small
        ? name + " " + status
        : name +
          "  " +
          link(item.job.pr) +
          "   " +
          bar(item.count * 20, width - 56, item.merged ? green : blue) +
          "  " +
          status;
      add(line);
    });
  function timeline() {
    const n = Math.max(5, width - 13);
    add(paint(blue, "00:00   ──   elapsed   ──   " + clock(time)));
    for (const item of items) {
      const track = Array<string>(n).fill("·");
      const position = (t: number) => Math.floor((t / time) * (n - 1));
      track[position(item.job.draft)] = "D";
      for (const a of item.attempts) {
        track[position(a.commit)] = "◆";
        if (a.start <= time)
          track.fill(
            paint(blue, "━"),
            position(a.start),
            position(Math.min(time, a.end)) + 1,
          );
      }
      if (item.reviewed) track[position(item.job.review)] = "R";
      if (item.merged) track[position(item.job.merge)] = paint(green, "✓");
      add(
        (item.job === job ? "› " : "  ") +
          "#" +
          item.job.id +
          "  " +
          track.join("") +
          "  " +
          (item.merged ? paint(green, clock(item.job.merge)) : " …"),
      );
    }
    add("D draft   ◆ commit   ━ CI   R review", "✓ merge   · unobserved");
  }
  function evidence() {
    add(clock(job.draft) + "   Draft opened");
    for (const a of attempts) {
      add(
        clock(a.commit) +
          "   " +
          a.head +
          (a === job.attempts[0] ? "   Contract" : "   Repair"),
      );
      if (time >= a.start)
        add(
          clock(a.start) +
            "   Docs CI" +
            (time >= a.end ? " passed at " + clock(a.end) : " running"),
        );
    }
    if (reviewed) add(clock(job.review) + "   Review receipt");
    if (merged) add(paint(green, clock(job.merge) + "   Merge confirmed"));
    if (exception)
      add(
        paint(
          amber,
          exception === "m"
            ? "Review receipt missing"
            : "Retry requires a decision",
        ),
      );
    if (s.expanded || s.view === 6) {
      add(
        "",
        url(job.pr),
        "GitHub · 14 Dec 2026 · UTC",
        "Offsets from 18:23:38",
      );
      if (job.id === 2)
        add(
          "00:00   Scheduler interrupted",
          "00:07   Draft reconciled",
          "Supervisor remained running",
        );
      if (attempts.length > 1)
        add(
          "Repair · unknown layer classification",
          "must leave coverage incomplete.",
        );
    }
  }
  switch (s.view) {
    case 1:
      taskRows();
      add("");
      detail();
      add("");
      if (s.expanded) evidence();
      else {
        timeline();
        if (done && rows >= 30) usage();
      }
      break;
    case 2:
      add(
        "HEXAGON  #27  Roadmap",
        "  └─ #22  Architecture contracts",
        "     ├─ #1  Doctrine",
        "     ├─ #2  Law IV catalog",
        "     ├─ #3  Project policy",
        "     ├─ #4  Architecture facts",
        "     └─ #5  Follow-up",
        "",
        title,
        "Scope · #2 through #4 only",
      );
      break;
    case 3:
      add(
        "#1 Doctrine",
        " │",
        " ├── #2 → #5",
        " ├── #3 → #6, #16",
        " └── #4 → #7, #8, #9, #14, #16",
        "",
        title,
        "Direct successors",
        job.next.map((n) => "#" + n).join("  "),
        "Other prerequisites may apply.",
      );
      break;
    case 4:
      detail();
      for (const a of attempts) {
        const final = head === a;
        add(
          "",
          "◆ " + a.head + (final ? "" : "   superseded"),
          "├── Docs CI   " +
            (time >= a.end
              ? "✓ passed"
              : time >= a.start
                ? "running"
                : "pending"),
          "└── Review    " + (final && reviewed ? "✓ receipt" : "unconfirmed"),
        );
      }
      add(
        "    ↓",
        merged ? paint(green, "✓ Merged") : "○ Merge unconfirmed",
        "Receipt alone grants no authority.",
      );
      break;
    case 5:
      add(title);
      timeline();
      usage();
      break;
    case 6:
      add(title);
      evidence();
      break;
  }
  function usage() {
    add("", "Token usage · partial");
    if (done) {
      for (const j of jobs)
        add(
          "#" +
            j.id +
            "  " +
            bar(j.writerK / 7.72, Math.max(1, width - 18), blue) +
            "  ~" +
            j.writerK +
            "k",
        );
      add(
        "All " + bar(100, Math.max(1, width - 18), amber) + "  ~772k",
        "First three rows · writers",
        "Last row · pooled reviews",
        "Coordinator and remote usage unknown",
      );
    } else add("Only final totals were captured.");
  }
  const footer = small
    ? ["1–6 view  ↑↓ task  [ ] time  q quit", "w wait  m gap  d decide  f end"]
    : [
        "↑↓ task   [ ] time   Enter details   PgUp/Dn scroll   q quit",
        "w CI wait   m missing evidence   d decision   f finish",
      ];
  const room = Math.max(1, rows - summary.length - footer.length);
  const stride = Math.min(room, 3);
  const last = Math.max(0, body.length - room);
  const scroll = Math.min(s.scroll, Math.ceil(last / stride));
  const from = Math.min(scroll * stride, last);
  const main = body.slice(from, from + room);
  if (from + room < body.length)
    footer[0] = small ? "PgDn more  ↑↓ task  1–6 view  q quit" : footer[0];
  if (rows > 15) while (main.length < room) main.push("");
  const text = [...summary, ...main, ...footer.map((x) => paint(muted, x))]
    .slice(0, rows)
    .map((line) =>
      Bun.stringWidth(line) <= width
        ? line
        : clipToWidth(stripAnsi(line), width),
    )
    .join("\n");
  return { scroll, text };
}
