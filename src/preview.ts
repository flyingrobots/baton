import intervals from "./intervals.json";
import { commits, observations } from "./history";
import {
  stepper,
  progressBar,
  stripAnsi,
  clipToWidth,
  hyperlink,
} from "@flyingrobots/bijou";
import { context, palette, rgb } from "./theme";
import { jobs, inspect, type State } from "./replay";
export { initial, navigate } from "./replay";
const ctx = { ...context, mode: "static" as const };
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
const green = rgb(palette.green),
  teal = rgb(palette.teal),
  amber = rgb(palette.amber),
  blue = rgb(palette.blue),
  purple = rgb(palette.purple),
  muted = rgb(palette.muted),
  coral = rgb(palette.coral);
export function render(s: State, columns: number, rows: number, color = false) {
  return viewport(s, columns, rows, color).text;
}

export function viewport(
  s: State,
  columns: number,
  rows: number,
  color = false,
  framed = false,
) {
  if (framed ? columns < 37 || rows < 9 : columns < 38 || rows < 11)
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
  const tone = done ? green : s.scenario ? amber : coral;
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
        : [
            ...new Set(items.filter((i) => !i.merged).map((i) => i.status)),
          ].join(" · ");
  const wide = width >= 78;
  const right = (a: string, b: string, n = width) =>
    a +
    " ".repeat(Math.max(1, n - Bun.stringWidth(a) - Bun.stringWidth(b))) +
    b;
  const mode = s.scenario ? "SIMULATION" : "REPLAY";
  const heading = paint(
    teal,
    small ? "HEXAGON · Pilot 4" : "BATON / HEXAGON · Pilot 4",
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
            paint(tone, "Operation · " + next),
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
  const title = paint(teal, "› " + selected) + "  " + link(job.pr);
  const focus = attempts.find((a) => a.head === s.selection) ?? head;
  function highlight(line: string, active: boolean) {
    if (!active || !color) return line;
    const bg = "\x1b[48;2;" + rgb(palette.selected) + "m";
    return (
      bg +
      line.replaceAll("\x1b[0m", "\x1b[0m" + bg) +
      " ".repeat(Math.max(0, width - Bun.stringWidth(line))) +
      "\x1b[0m"
    );
  }
  function inspector() {
    if (!focus) {
      add("Draft only · no commit observed");
      return;
    }
    const width = Math.max(10, columns - 5);
    const first = body.length;
    const info = commits[focus.head];
    const wrap = (text: string) => {
      let line = "";
      for (let word of text.split(" ")) {
        if (Bun.stringWidth(word) > width) {
          if (line) add(line);
          line = "";
          while (word.length > width) {
            add(word.slice(0, width));
            word = word.slice(width);
          }
        }
        if (line && Bun.stringWidth(line + " " + word) > width) {
          add(line);
          line = "";
        }
        line += (line ? " " : "") + word;
      }
      add(line);
    };
    const address =
      "https://github.com/flyingrobots/hexagon/commit/" + focus.head;
    const id =
      color && !framed
        ? hyperlink(focus.head, address, { ctx, fallback: "text" })
        : focus.head;
    add(
      paint(
        blue,
        right(
          "Inspecting " + id,
          clock(focus.commit) + (wide ? "  ·  ← → commits" : ""),
          width,
        ),
      ),
    );
    if (info) {
      wrap(info.subject);
      wrap(
        info.diff +
          "  ·  docs/topics/" +
          info.topic +
          "/README.md" +
          (info.index ? "  ·  docs/README.md" : ""),
      );
    }
    if (job.id === 4) {
      const history = observations(attempts, time, reviewed);
      if (!history.length) add("No review evidence yet");
      for (const r of history) {
        const label = r.head === focus.head ? "› " : "  ";
        const source =
          color && !framed
            ? hyperlink(r.head, url(job.pr) + "#issuecomment-" + r.source, {
                ctx,
                fallback: "text",
              })
            : r.head;
        wrap(label + source + "  " + r.text);
      }
    } else if (reviewed) wrap(focus.head + "  Baker Street · READY");
    else add("No review receipt yet");
    if (framed && (s.expanded || s.view === 6)) {
      wrap(address);
      if (job.id === 4)
        for (const source of new Set(
          observations(attempts, time, reviewed)
            .filter((r) => r.head === focus.head)
            .map((r) => r.source),
        ))
          wrap(url(job.pr) + "#issuecomment-" + source);
    }
    const lines = body.splice(first);
    const label = "╭─ Commit · #" + job.id + " ";
    add(
      paint(
        muted,
        label + "─".repeat(Math.max(0, width + 3 - label.length)) + "╮",
      ),
    );
    for (const line of lines)
      add(
        paint(muted, "│ ") +
          line +
          " ".repeat(Math.max(0, width - Bun.stringWidth(line))) +
          paint(muted, " │"),
      );
    add(paint(muted, "╰" + "─".repeat(width + 2) + "╯"));
  }
  const checkpoints = ["Draft", "Commit", "CI", "Review", "Merge"];
  const steps = stripAnsi(
    stepper(
      checkpoints.map((label) => ({ label })),
      { ctx, current: count },
    ),
  );
  const parts = steps.split(/ ── /);
  const slack = width - parts.reduce((n, p) => n + Bun.stringWidth(p), 0);
  const stretched =
    wide && parts.length === 5
      ? parts
          .map((p, i) =>
            i === 0
              ? p
              : " " +
                "─".repeat(
                  Math.floor(slack / 4) - 2 + (i <= slack % 4 ? 1 : 0),
                ) +
                " " +
                p,
          )
          .join("")
      : steps;
  const detail = () =>
    add(
      wide
        ? right(title, "Task checkpoints · " + (head?.head ?? "draft"))
        : title,
      paint(
        merged ? green : exception ? amber : coral,
        small ? count + "/5 checkpoints · " + items[s.index].status : stretched,
      ),
    );
  function taskName(j: typeof job) {
    const label =
      (j === job ? "› " : "  ") + "#" + j.id + " " + j.name.padEnd(18);
    return j === job ? paint(teal, label) : label;
  }
  function timeline() {
    const ciGlyph = color ? "▄" : "▀";
    const n = width - (wide ? 48 : 12);
    const axis = right("00:00", clock(time), n);
    const mid = Math.floor((n - 5) / 2);
    if (rows > 31) add("");
    add(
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
      if (first && first.commit > j.draft)
        track.fill(paint(teal, "▄"), position(j.draft), position(first.commit));
      else mark(j.draft, teal, "D");
      for (const a of item.attempts) {
        if (a.start <= time && a.end > time) mark(a.start, amber, "○");
        if (a.start <= time && a.end <= time && a.end > a.start)
          track.fill(
            paint(amber, ciGlyph),
            position(a.start),
            Math.max(position(a.start) + 1, position(a.end)),
          );
      }
      for (const a of item.attempts)
        mark(a.commit, blue, j === job && a === focus ? "▣" : "┃");
      if (item.reviewed) mark(j.review, purple, "●");
      if (item.merged) mark(j.merge, green, "◆");
      const label = wide
        ? taskName(j) + "  " + link(j.pr) + "  "
        : (j === job ? "› " : "  ") + "#" + j.id + "  ";
      const end = item.merged
        ? paint(green, wide ? "✓ MERGED" : "✓")
        : paint(item.exception ? amber : coral, wide ? item.status : "…");
      add(highlight(label + track.join("") + " " + end, j === job));
    }
    add(
      ...(wide
        ? [
            paint(teal, "  ▄ Draft → commit") +
              "    " +
              paint(blue, "┃ Commit") +
              "    " +
              paint(amber, ciGlyph + " Docs CI") +
              "    " +
              paint(purple, "● Review") +
              "    " +
              paint(green, "◆ Merged"),
          ]
        : [
            paint(teal, "▄ Draft → commit") + paint(blue, "   ┃ Commit"),
            paint(amber, ciGlyph + " Docs CI") +
              paint(purple, "   ● Review") +
              paint(green, "   ◆ Merged"),
          ]),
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
    }
  }
  switch (s.view) {
    case 1:
      if (wide) timeline();
      if (rows >= 35) add("");
      detail();
      if (wide && attempts.length) {
        const times = attempts
          .filter((a) => a.end <= time)
          .map((a) => clock(a.end - a.start));
        add(
          paint(
            muted,
            "Draft span " +
              clock(attempts[0].commit - job.draft) +
              (times.length ? "  Docs CI " + times.join(" + ") : "") +
              (reviewed ? "  Receipt " + clock(job.review) : "") +
              (merged ? "  Merged at " + clock(job.merge) : ""),
          ),
        );
      }
      if (done && wide && !s.expanded) usage();
      if (rows >= 35) add("");
      inspector();
      if (s.expanded) evidence();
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
      if (done && wide)
        add(
          "",
          paint(muted, "  Bijou Mermaid · measured intervals · 00:06 to 04:53"),
          ...intervals.chart.map((line) =>
            highlight(line, line.startsWith(" Task " + job.id + " ")),
          ),
        );
      usage();
      break;
    case 6:
      add(title);
      inspector();
      evidence();
      break;
  }
  function usage() {
    add(
      "",
      paint(
        muted,
        wide
          ? "  Observed token usage · partial · includes cached input"
          : "Observed token usage · partial",
      ),
    );
    if (!wide) add("Includes cached input");
    if (!done) {
      add("Only final totals were captured.");
      return;
    }
    const pool = 772;
    const sum = jobs.reduce((n, j) => n + j.writerK, pool);
    const n = width - 46;
    const row = (name: string, k: number, tint: string, active: boolean) => {
      const fraction = ((100 * k) / sum).toFixed(1) + "%";
      const values = "  ~" + k + "k   " + fraction;
      add(
        highlight(
          name +
            paint(
              tint,
              values +
                (wide ? "   " + "▄".repeat(Math.round((n * k) / pool)) : ""),
            ),
          active,
        ),
      );
    };
    for (const j of jobs)
      row(
        wide ? taskName(j) : "#" + j.id + " Writer",
        j.writerK,
        teal,
        j === job,
      );
    row("  Pooled reviews".padEnd(wide ? 23 : 16), pool, purple, false);
    add(
      paint(
        muted,
        wide
          ? "  ~" +
              sum.toLocaleString("en-US") +
              "k observed · 100%    Writer 61.1%   Reviews 38.9%    Other usage unknown"
          : "~1,985k observed · 100%",
      ),
    );
  }
  const footer = small
    ? ["1–6 view  ↑↓ task  ←→ commit  q quit", "w wait  m gap  d decide  f end"]
    : [
        "↑↓ task   ←→ commit   [ ] time   Enter details   PgUp/Dn scroll   q quit",
        "w CI wait   m missing evidence   d decision   f finish",
      ];
  if (s.view === 1 || s.view === 6) {
    const context = paint(teal, "Details · " + selected);
    if (width >= 99) summary[5] = right(summary[5], context);
    else summary.push(context);
  }
  if (rows <= 15) summary.splice(1, small ? 1 : 0);
  if (rows <= 15) summary.splice(summary.indexOf(""), 1);
  if (framed) {
    footer.length = 0;
    if (width < 95)
      footer.push(
        width < 55
          ? "? Help  F2 Settings  N Alerts  q Quit"
          : "↑↓ Task  ←→ Commit  [ ] Time  ? Help  F2 Settings  N Alerts",
      );
    if (rows < 11)
      summary.splice(
        0,
        summary.length,
        mode + " · " + views[s.view - 1] + " · " + clock(time),
        clipToWidth(selected, width),
        paint(tone, next),
      );
  }
  const room = Math.max(1, rows - summary.length - footer.length);
  const stride = Math.min(room, 3);
  const last = Math.max(0, body.length - room);
  const scroll = Math.min(s.scroll, Math.ceil(last / stride));
  const from = Math.min(scroll * stride, last);
  const main = body.slice(from, from + room);
  if (!framed && from + room < body.length)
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
