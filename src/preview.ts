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
const green = "91;224;155",
  teal = "72;202;183",
  amber = "250;181;101",
  blue = "134;202;255",
  purple = "193;164;255",
  muted = "157;157;171";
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
  const small = width < 70;
  const paint = (tone: string, label: string) =>
    color ? "\x1b[38;2;" + tone + "m" + label + "\x1b[0m" : label;
  const bar = (value: number, n: number, tone: string) => {
    const filled = Math.round((n * value) / 100);
    const solid = stripAnsi(
      progressBar(100, { ctx, width: Math.max(1, filled), showPercent: false }),
    );
    return (
      paint(tone, solid.slice(0, filled).replaceAll("█", "─")) +
      paint(muted, "┄".repeat(n - filled))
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
  const wide = width >= 78;
  const right = (a: string, b: string, n = width) =>
    a +
    " ".repeat(Math.max(1, n - Bun.stringWidth(a) - Bun.stringWidth(b))) +
    b;
  const mode = s.scenario ? "SIMULATION" : "REPLAY";
  const heading = paint(
    teal,
    small ? "BATON HEXAGON P4" : "BATON / HEXAGON · P4",
  );
  const summary = [
    right(heading, mode + "  " + clock(time)),
    ...(small
      ? [
          "Ship 3 contracts",
          paint(tone, state + "   " + total + "/3 merged   " + pct + "%"),
        ]
      : [
          right(
            "Publish three architecture contracts",
            paint(tone, state + "   " + total + "/3 merged"),
          ),
        ]),
    bar(pct, width - 6, tone) + "  " + (pct + "%").padStart(4),
    ...(small
      ? [paint(tone, next), "Worker activity unknown"]
      : [
          right(
            paint(tone, next),
            done ? "Finished 18:31:23 UTC" : "Worker activity unknown",
          ),
        ]),
    "",
    small
      ? s.view + " / 6   " + views[s.view - 1]
      : views
          .map((v, i) =>
            paint(s.view === i + 1 ? teal : muted, i + 1 + " " + v),
          )
          .join("  "),
  ];
  const body: string[] = [];
  const add = (...lines: string[]) => body.push(...lines);
  const selected = "#" + job.id + " " + job.name;
  const link = (pr: number) =>
    color
      ? paint(
          blue,
          "\x1b[4m" +
            hyperlink("PR #" + pr, url(pr), { ctx, fallback: "text" }) +
            "\x1b[24m",
        )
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
  function taskName(j: typeof job) {
    const label =
      (j === job ? "› " : "  ") + "#" + j.id + " " + j.name.padEnd(18);
    return j === job ? paint(teal, label) : label;
  }
  function timeline() {
    const n = width - (wide ? 48 : 12);
    const axis = right("00:00", clock(time), n);
    const mid = Math.floor((n - 5) / 2);
    add(
      "",
      paint(
        muted,
        (wide ? "  TASK                   PR      " : "      ") +
          (n >= 20
            ? axis.slice(0, mid) +
              clock(Math.floor(time / 2)) +
              axis.slice(mid + 5)
            : axis),
      ),
    );
    for (const item of items) {
      const j = item.job;
      const track = Array<string>(n).fill(" ");
      const position = (t: number) => Math.floor((t / time) * (n - 1));
      const mark = (t: number, hue: string, symbol: string) => {
        track[position(t)] = paint(hue, symbol);
      };
      const first = item.attempts[0];
      if (first)
        track.fill(paint(teal, "▄"), position(j.draft), position(first.commit));
      else mark(j.draft, teal, "D");
      for (const a of item.attempts) {
        mark(a.commit, blue, "┃");
        if (a.start <= time)
          track.fill(
            paint(amber, "▀"),
            position(a.start),
            position(Math.min(time, a.end)) + 1,
          );
      }
      if (item.reviewed) mark(j.review, purple, "●");
      if (item.merged) mark(j.merge, green, "◆");
      const label = wide
        ? taskName(j) + "  " + link(j.pr) + "  "
        : (j === job ? "› " : "  ") + "#" + j.id + "  ";
      const end = item.merged
        ? paint(green, wide ? "✓ MERGED" : "✓")
        : paint(item.exception ? amber : blue, wide ? item.status : "…");
      add(label + track.join("") + " " + end);
    }
    add(
      ...(wide
        ? [
            paint(teal, "  ▄ Draft → commit") +
              "    " +
              paint(blue, "┃ Commit") +
              "    " +
              paint(amber, "▀ Docs CI") +
              "    " +
              paint(purple, "● Review") +
              "    " +
              paint(green, "◆ Merged"),
          ]
        : ["▄ Draft → commit   ┃ Commit", "▀ Docs CI   ● Review   ◆ Merged"]),
    );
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
      if (!wide)
        for (const item of items)
          add(
            taskName(item.job) +
              " " +
              paint(item.merged ? green : blue, item.status),
          );
      if (wide) timeline();
      add("");
      detail();
      if (s.expanded) evidence();
      else if (done && wide) usage();
      else if (!wide) timeline();
      else
        add(
          "",
          paint(muted, "Last recorded checkpoint"),
          items[s.index].status + " · " + (head?.head ?? "draft"),
        );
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
    add("", paint(muted, "  Token usage · partial"));
    if (!done) {
      add("Only final totals were captured.");
      return;
    }
    const n = width - (wide ? 37 : 14);
    const segment = (k: number, hue: string) =>
      paint(hue, "▄".repeat(Math.round((n * k) / 772)));
    for (const j of jobs)
      add(
        (wide ? taskName(j) : "  #" + j.id) +
          "   " +
          paint(teal, "~" + j.writerK + "k") +
          "   " +
          segment(j.writerK, teal),
      );
    add(
      (wide ? "  Pooled reviews".padEnd(23) : "  PR") +
        "   " +
        paint(purple, "~772k") +
        "   " +
        segment(772, purple),
    );
    add(
      paint(teal, "  Writer") +
        "    " +
        paint(purple, "Pooled reviews") +
        (wide
          ? paint(muted, "    ·    Coordinator and remote usage unknown")
          : ""),
    );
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
