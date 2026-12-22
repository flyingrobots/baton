import { parseAnsiToSurface } from "@flyingrobots/bijou";
import { quit, run, type App, type Cmd } from "@flyingrobots/bijou-tui";
import { homedir } from "node:os";
import { join } from "node:path";
import { context } from "../theme";
import { follow } from "./follow";
import { split } from "./lines";
import { renderLive } from "./render";
import { moveSelection } from "./selection";
import { Swarm } from "./swarm";
import { HistoryTail, directoryFiles } from "./tail";
import { parseZoneMode, toggleZone, type Zone } from "./zone";

// The shell around the live view. It owns the wall clock and the inputs:
// the local history directory, standard input and `--follow` commands.
// It never acks, writes to GitHub or dispatches work.

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const values = (name: string) =>
  args.flatMap((a, i) => (a === name && args[i + 1] ? [args[i + 1]!] : []));

const historyDir =
  values("--history")[0] ??
  process.env.PARLEY_VOUS_HISTORY ??
  join(homedir(), ".local", "state", "parley-vous", "history");
const useHistory = !flag("--no-history");
const useStdin = !process.stdin.isTTY && !flag("--no-stdin");
const follows = values("--follow");
const snapshot = flag("--once") || flag("--human") || !process.stdout.isTTY;
const color = !flag("--human") && process.env.NO_COLOR === undefined;
const POLL_MS = 1000;
const mode = parseZoneMode(values("--tz")[0]);
if (mode === undefined || (flag("--tz") && values("--tz").length === 0)) {
  console.error("baton live: --tz takes utc or local");
  process.exit(2);
}
// The edge reads the host's zone; rendering only formats with it.
const resolveZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const startZone: Zone = { mode, resolve: resolveZone };

if (flag("--help")) {
  console.log(`bun run live [options]

Follow the Parley-vous history stream and show hosts, agents, the
attention inbox and raw events. Read-only.

  --history DIR    history directory (default $PARLEY_VOUS_HISTORY or
                   ~/.local/state/parley-vous/history)
  --no-history     do not read the history directory
  --follow CMD     also read JSON Lines from a command, for example
                   --follow "ssh mac-desk-lan crowd-control watch"
  --no-stdin       ignore piped standard input
  --once, --human  print one plain snapshot and exit; reads piped input
                   and each --follow command to its end
  --tz utc|local   print clock times in UTC (default) or this host's
                   zone; press z in the view to switch

Piped standard input is read as another stream:
  ssh mac-desk-lan crowd-control watch | bun run live`);
  process.exit(0);
}

const swarm = new Swarm();
const tail = useHistory
  ? new HistoryTail(directoryFiles(historyDir))
  : undefined;
// `at` is undefined for lines that were already on disk: old evidence.
const ingest = (source: string, lines: string[], at: number | undefined) => {
  for (const line of lines) swarm.ingest(line, source, at);
};
if (tail) ingest("history", tail.poll(), undefined);

async function readStream(
  stream: AsyncIterable<Uint8Array>,
  source: string,
  onLines: (lines: string[]) => void,
) {
  const decoder = new TextDecoder();
  let rest = "";
  for await (const chunk of stream) {
    const parts = split(rest, decoder.decode(chunk, { stream: true }));
    rest = parts.rest;
    if (parts.lines.length) onLines(parts.lines);
  }
  const last = split(rest, decoder.decode() + "\n");
  if (last.lines.length) onLines(last.lines);
}

// Stop `--follow` commands, and whatever they started, when the view exits.
const children: { stop(): void }[] = [];
process.on("exit", () => children.forEach((child) => child.stop()));

function streams() {
  const list: [string, AsyncIterable<Uint8Array>][] = [];
  if (useStdin) list.push(["stdin", Bun.stdin.stream()]);
  for (const command of follows) {
    const child = follow(command);
    children.push(child);
    list.push([command, child.stream]);
  }
  return list;
}

if (snapshot) {
  // A snapshot reads standard input and every --follow command to its end.
  // It reads recorded lines, so none of them counts as live.
  await Promise.all(
    streams().map(([source, stream]) =>
      readStream(stream, source, (lines) => ingest(source, lines, undefined)),
    ),
  );
  console.log(
    renderLive(swarm, {
      now: Date.now(),
      width: process.stdout.columns || 110,
      height: Number(values("--rows")[0] ?? 48),
      color: color && Boolean(process.stdout.isTTY),
      selected: 0,
      zone: startZone,
    }),
  );
  process.exit(0);
}

if (useStdin) {
  // Standard input carries data, so there is no keyboard: repaint plainly.
  let dirty = true;
  const paint = () => {
    if (!dirty) return;
    dirty = false;
    const frame = renderLive(swarm, {
      now: Date.now(),
      width: process.stdout.columns || 110,
      height: process.stdout.rows || 40,
      color,
      selected: 0,
      zone: startZone,
    });
    process.stdout.write("\x1b[H\x1b[2J" + frame);
  };
  const restore = () => process.stdout.write("\x1b[?25h\x1b[?1049l");
  process.stdout.write("\x1b[?1049h\x1b[?25l");
  process.on("exit", restore);
  process.on("SIGINT", () => process.exit(0));
  setInterval(() => {
    if (tail) ingest("history", tail.poll(), Date.now());
    dirty = true; // ages change every second even without new lines
    paint();
  }, POLL_MS);
  for (const [source, stream] of streams())
    readStream(stream, source, (lines) => {
      ingest(source, lines, Date.now());
      dirty = true;
    }).then(() => swarm.end(source, Date.now()));
  paint();
} else {
  type Msg =
    | { type: "lines"; source: string; lines: string[]; at: number }
    | { type: "ended"; source: string; at: number }
    | { type: "tick"; at: number };
  type Model = {
    now: number;
    width: number;
    height: number;
    selected: number;
    version: number;
    zone: Zone;
  };

  const every: Cmd<Msg> = (emit) => {
    const poll = () => {
      const at = Date.now();
      if (tail) {
        const lines = tail.poll();
        if (lines.length) emit({ type: "lines", source: "history", lines, at });
      }
      emit({ type: "tick", at });
    };
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => clearInterval(id);
  };
  const follow: Cmd<Msg>[] = streams().map(
    ([source, stream]) =>
      async (emit) => {
        await readStream(stream, source, (lines) =>
          emit({ type: "lines", source, lines, at: Date.now() }),
        );
        emit({ type: "ended", source, at: Date.now() });
        return undefined;
      },
  );

  const app: App<Model, Msg> = {
    init: () => [
      {
        now: Date.now(),
        width: process.stdout.columns || 110,
        height: process.stdout.rows || 40,
        selected: 0,
        version: 0,
        zone: startZone,
      },
      [every, ...follow],
    ],
    update(msg, model) {
      switch (msg.type) {
        case "lines":
          ingest(msg.source, msg.lines, msg.at);
          return [{ ...model, now: msg.at, version: model.version + 1 }, []];
        case "ended":
          swarm.end(msg.source, msg.at);
          return [{ ...model, now: msg.at, version: model.version + 1 }, []];
        case "tick":
          return [{ ...model, now: msg.at }, []];
        case "resize":
          return [{ ...model, width: msg.columns, height: msg.rows }, []];
        case "key": {
          if (msg.key === "q" || (msg.ctrl && msg.key === "c"))
            return [model, [quit()]];
          if (msg.key === "z")
            return [{ ...model, zone: toggleZone(model.zone) }, []];
          const count = swarm.inbox(model.now).filter((i) => !i.acked).length;
          const selected = moveSelection(model.selected, msg.key, count);
          return [{ ...model, selected }, []];
        }
        default:
          return [model, []];
      }
    },
    view: (model) =>
      parseAnsiToSurface(
        renderLive(swarm, {
          now: model.now,
          width: model.width,
          height: model.height,
          color,
          selected: model.selected,
          keys: true,
          zone: model.zone,
        }),
        model.width,
        model.height,
      ),
  };
  await run(app, { ctx: context, altScreen: true, hideCursor: true });
  process.exit(0);
}
