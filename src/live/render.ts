import { palette, rgb } from "../theme";
import {
  gib,
  type AgentRow,
  type HostView,
  type ItemView,
  type Swarm,
} from "./swarm";
import { UTC, clock, zoneLabel, type Zone } from "./zone";

// Render the live view as text. Every color has a text equivalent. Ages are
// measured from `now`, which the caller supplies, so a repaint without new
// lines shows older evidence rather than a fresh observation. Clock times
// print in `zone`, UTC unless the caller says otherwise; the zone never
// changes an age.

export type LiveOptions = {
  now: number;
  width: number;
  height: number;
  color: boolean;
  selected: number;
  keys?: boolean;
  zone?: Zone;
};

type Span = [text: string, hex?: string];
type Line = Span[];

const { green, amber, coral, blue, teal, muted, ivory, purple } = palette;
const STATE_COLOR: Record<string, string> = {
  ok: green,
  tight: amber,
  pressure: amber,
  overloaded: coral,
  critical: coral,
};
const PHASE_COLOR: Record<string, string> = {
  starting: muted,
  red: coral,
  green: green,
  review: blue,
  ci: amber,
  blocked: coral,
  done: teal,
  working: ivory,
};
const STALE_AGENT_MS = 15 * 60_000; // crowd-control's default --stale-minutes
const SPARK = "▁▂▃▄▅▆▇█";

export function age(ms: number | undefined): string {
  if (ms === undefined) return "?";
  if (ms < 0) return `-${age(-ms)}`;
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h${String(m % 60).padStart(2, "0")}`;
  return `${Math.floor(h / 24)}d`;
}

const pct = (part: number | undefined, whole: number | undefined) =>
  part === undefined || !whole ? "?" : `${Math.round((part / whole) * 100)}%`;
const pad = (text: string, n: number) =>
  text.length >= n ? text.slice(0, n) : text + " ".repeat(n - text.length);

function spark(values: (number | undefined)[]) {
  return values
    .filter((v): v is number => v !== undefined)
    .slice(-8)
    .map((v) => SPARK[Math.min(7, Math.max(0, Math.floor(v * 8)))])
    .join("");
}

function arrow(values: (number | undefined)[]) {
  const known = values.filter((v): v is number => v !== undefined);
  if (known.length < 2) return "";
  const [a, b] = known.slice(-2) as [number, number];
  return b > a * 1.1 ? "↑" : b < a * 0.9 ? "↓" : "→";
}

function header(swarm: Swarm, o: LiveOptions, zone: Zone): Line[] {
  const f = swarm.freshness(o.now);
  const at = (t: number | undefined) => clock(t, zone);
  const counts = swarm.counts();
  const state = {
    waiting: ["WAITING", muted],
    backfill: ["BACKFILL", muted],
    live: ["LIVE", green],
    quiet: ["QUIET", amber],
    ended: ["ENDED", coral],
  }[f.state];
  const plural = (n: number, word: string) =>
    `${n} ${word}${n === 1 ? "" : "s"}`;
  return [
    [
      ["BATON SWARM", teal],
      [" · read-only · "],
      [state[0]!, state[1]],
      [
        f.sinceLine === undefined
          ? " · no new line since start"
          : ` · last line ${age(f.sinceLine)} ago`,
      ],
      [
        f.newest === undefined
          ? ""
          : f.sinceEvent !== undefined && f.sinceEvent < 0
            ? ` · newest event ${at(f.newest)}, ${age(-f.sinceEvent)} ahead of this clock`
            : ` · newest event ${age(f.sinceEvent)} ago (${at(f.newest)})`,
      ],
    ],
    [
      [
        `${plural(counts.lines, "line")} · ${plural(counts.sources, "source")} · ${plural(counts.duplicates, "duplicate")} · ${counts.malformed} malformed · ${zoneLabel(o.now, zone)}`,
        muted,
      ],
    ],
  ];
}

function hostLine(h: HostView, now: number): Line {
  const c = h.capacity;
  const state = c?.state ?? "unknown";
  const mem = h.trend.map((s) => s.memUsed);
  const load = h.trend.map((s) => s.loadPerCore);
  const latest = Math.max(c?.t ?? 0, h.disk?.t ?? 0, h.docker?.t ?? 0);
  const memText =
    c?.total && c.headroom !== undefined
      ? pct(c.total - c.headroom, c.total)
      : "?";
  const loadNow = load.at(-1);
  const vm =
    h.docker?.used !== undefined && h.docker.limit
      ? `vm ${pct(h.docker.used, h.docker.limit)} ${gib(h.docker.used)}`
      : c?.dockerVm !== undefined
        ? `vm ${gib(c.dockerVm)}`
        : "vm ?";
  const disk = h.disk
    ? `disk ${h.disk.usedBasisPoints === undefined ? "?" : Math.round(h.disk.usedBasisPoints / 100) + "%"} ${h.disk.state.toUpperCase()}`
    : "disk ?";
  return [
    [" " + pad(h.host, 12)],
    [pad(state.toUpperCase(), 11), STATE_COLOR[state] ?? muted],
    [`mem ${pad(memText, 4)} `],
    [pad(spark(mem), 9), teal],
    [
      `load ${loadNow === undefined ? "?" : loadNow.toFixed(2)}/core${arrow(load)}  `,
    ],
    [`swap ${pct(c?.swapUsed, c?.swapTotal)}  `],
    [pad(disk, 18), STATE_COLOR[h.disk?.state ?? ""] ?? muted],
    [`  ${vm}  `],
    [latest ? age(now - latest) : "?", muted],
  ];
}

function agentLine(a: AgentRow, now: number): Line {
  const since = a.lastSeen === undefined ? undefined : now - a.lastSeen;
  const quiet = !a.stale && since !== undefined && since >= STALE_AGENT_MS;
  return [
    [" " + pad(a.agent, 14) + " "],
    [pad(a.host, 12) + " "],
    [pad(a.task ?? "-", 16) + " "],
    [pad(a.phase ?? "-", 9), PHASE_COLOR[a.phase ?? ""] ?? muted],
    [pad(a.pr === undefined ? "-" : `#${a.pr}`, 7)],
    [pad(a.head ?? "-", 10)],
    [pad(age(since), 6), quiet ? amber : muted],
    a.stale ? ["STALE", coral] : quiet ? ["quiet", amber] : [""],
  ];
}

function itemLine(
  i: ItemView,
  now: number,
  selected: boolean,
  zone: Zone,
): Line {
  const deferred = i.deferredUntil > now;
  const raised = i.raisedAt === undefined ? undefined : now - i.raisedAt;
  return [
    [selected ? "›" : " ", teal],
    [pad(i.id, 29) + " "],
    [pad(i.kind, 16), deferred ? muted : purple],
    [pad([i.agent, i.host].filter(Boolean).join("@"), 22)],
    [pad(age(raised), 6), muted],
    i.overdue === "observed"
      ? ["OVERDUE ", coral]
      : i.overdue === "derived"
        ? ["overdue by age ", amber]
        : deferred
          ? [`deferred until ${clock(i.deferredUntil, zone)} `, muted]
          : [""],
    [i.note ?? "", muted],
  ];
}

export function renderLive(swarm: Swarm, o: LiveOptions): string {
  const { now } = o;
  const zone = o.zone ?? UTC;
  const hosts = swarm.hosts();
  const agents = swarm.agents();
  const all = swarm.inbox(now);
  const listed = all.filter((i) => !i.acked);
  const open = listed.filter((i) => i.deferredUntil <= now);
  const selected =
    listed.length === 0
      ? -1
      : Math.min(Math.max(0, o.selected), listed.length - 1);
  const choice = listed[selected];

  const attention: Line[] = [
    [
      ["ATTENTION", teal],
      [
        ` · ${open.length} open · ${listed.length - open.length} deferred · ${all.length - listed.length} acked`,
        muted,
      ],
    ],
    ...(listed.length === 0
      ? [[[" no open items", muted]] as Line]
      : listed.map((i, n) => itemLine(i, now, n === selected, zone))),
  ];
  const command: Line[] = choice
    ? [
        [
          [" ack: ", muted],
          [`crowd-control ack ${choice.id}`, amber],
          ["  (run it yourself; Baton does not run it)", muted],
        ],
      ]
    : [];
  // When the inbox does not fit, show a window around the selected item and
  // always keep the section header and the ack command.
  const fitAttention = (rows: number): Line[] => {
    const [head, ...body] = attention;
    const avail = rows - 1 - command.length;
    if (avail >= body.length) return [head!, ...body, ...command];
    if (avail < 3)
      return [head!, body[Math.max(0, selected)]!, ...command].slice(0, rows);
    const k = avail - 2;
    const start = Math.min(
      Math.max(0, selected - Math.floor(k / 2)),
      body.length - k,
    );
    const below = body.length - start - k;
    return [
      head!,
      [[start > 0 ? ` ↑ ${start} above` : "", muted]],
      ...body.slice(start, start + k),
      [[below > 0 ? ` ↓ ${below} below` : "", muted]],
      ...command,
    ];
  };
  const sections: [Line[], number, ((rows: number) => Line[])?][] = [
    [header(swarm, o, zone), 2],
    [
      [
        [["HOSTS", teal]],
        ...(hosts.length
          ? hosts.map((h) => hostLine(h, now))
          : [[[" no capacity records", muted]] as Line]),
      ],
      2,
    ],
    [[...attention, ...command], Math.min(4 + command.length, 7), fitAttention],
    [
      [
        [["AGENTS", teal]],
        [
          [
            " agent          host         task             phase    PR     head      last",
            muted,
          ],
        ],
        ...(agents.length
          ? agents.map((a) => agentLine(a, now))
          : [[[" no agent reports", muted]] as Line]),
      ],
      4, // headings, one agent and an overflow line
    ],
  ];
  const footer: Line[] = o.keys
    ? [
        [
          [
            "j/k select item · z UTC/local · q quit · Baton never acks, writes or dispatches",
            muted,
          ],
        ],
      ]
    : [];

  // Every section gets its minimum first, then the rest in order of
  // priority, keeping a few rows for the event tail.
  const out: Line[] = [];
  let room = o.height - footer.length;
  const give = sections.map(([lines, min]) => Math.min(lines.length, min));
  let spare =
    room -
    give.reduce((a, b) => a + b, 0) -
    Math.min(6, Math.max(0, room - 20));
  sections.forEach(([lines], i) => {
    const extra = Math.max(0, Math.min(lines.length - give[i]!, spare));
    give[i]! += extra;
    spare -= extra;
  });
  sections.forEach(([lines, , fit], i) => {
    const take = Math.min(give[i]!, Math.max(0, room));
    if (take === 0) return;
    if (fit) {
      const fitted = fit(take);
      out.push(...fitted);
      room -= fitted.length;
      return;
    }
    out.push(...lines.slice(0, take));
    if (take < lines.length && take > 1)
      out[out.length - 1] = [[` … ${lines.length - take + 1} more`, muted]];
    room -= take;
  });
  if (room >= 2) {
    out.push([
      ["EVENTS", teal],
      [" newest first", muted],
    ]);
    for (const e of swarm.tail(room - 1))
      out.push([
        [" " + clock(e.t, zone) + " ", muted],
        [pad(e.host ?? "-", 11) + " "],
        [e.event + " ", e.event === "malformed" ? coral : blue],
        [e.text, muted],
      ]);
  }
  out.push(...footer);
  return out
    .slice(0, o.height)
    .map((line) => paint(line, o.width, o.color))
    .join("\n");
}

function paint(line: Line, width: number, color: boolean) {
  let left = width;
  const pieces: Span[] = [];
  for (const [part, hex] of line) {
    if (left <= 0) break;
    const piece = part.slice(0, left);
    left -= piece.length;
    pieces.push([piece, hex]);
  }
  // Trim trailing blanks before coloring, so no line ends in padding.
  while (pieces.length && pieces.at(-1)![0].trimEnd() === "") pieces.pop();
  if (pieces.length)
    pieces[pieces.length - 1]![0] = pieces.at(-1)![0].trimEnd();
  return pieces
    .map(([piece, hex]) =>
      color && hex ? `\x1b[38;2;${rgb(hex)}m${piece}\x1b[39m` : piece,
    )
    .join("");
}
