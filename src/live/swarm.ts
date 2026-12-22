import {
  parseLine,
  type CapacityState,
  type DiskState,
  type Observation,
} from "./observation";

// A read-only projection of the Parley-vous history stream. It holds only
// what the lines say. `receivedAt` comes from the caller, so the projection
// never reads a clock, and a repaint can never refresh it.

type Of<T extends Observation["type"]> = Extract<Observation, { type: T }>;

export type CapacitySample = {
  t: number;
  state: CapacityState;
  memUsed?: number; // fraction of installed memory outside the headroom
  loadPerCore?: number;
};

export type HostView = {
  host: string;
  capacity?: Omit<
    Of<"capacity">,
    "type" | "event" | "key" | "forwarded" | "host"
  > & {
    t?: number;
  };
  disk?: {
    state: DiskState;
    mount?: string;
    usedBasisPoints?: number;
    t?: number;
  };
  docker?: { used?: number; limit?: number; containers: number; t?: number };
  trend: CapacitySample[];
};

export type AgentRow = {
  agent: string;
  host: string;
  task?: string;
  phase?: string;
  pr?: number;
  head?: string;
  lastStatus?: number;
  lastSeen?: number;
  stale: boolean;
};
type AgentField = "task" | "phase" | "pr" | "head" | "lastStatus" | "stale";

export type Overdue = "observed" | "derived" | "no";

export type ItemView = {
  id: string;
  kind: string;
  host?: string;
  agent?: string;
  note?: string;
  raisedAt?: number;
  acked: boolean;
  deferredUntil: number;
  overdue: Overdue;
};

export type TailEntry = {
  t?: number;
  host?: string;
  event: string;
  text: string;
  source: string;
};

export type Freshness = {
  state: "waiting" | "backfill" | "live" | "quiet" | "ended";
  sinceLine?: number;
  sinceEvent?: number;
  newest?: number;
};

type Item = Omit<ItemView, "overdue" | "acked" | "deferredUntil"> & {
  run: string;
  seq: number;
};
type Marks = {
  acked: boolean;
  overdue: boolean;
  defer?: { t: number; until: number };
};

export const LIVE_WITHIN_MS = 90_000; // watch heartbeats every 60 s
export const OVERDUE_AFTER_MS = 20 * 60_000; // crowd-control's default
const TREND = 24;
const TAIL = 400;
const SEEN = 100_000;

export class Swarm {
  private seen = new Set<string>();
  private seenOrder: string[] = [];
  private hostMap = new Map<string, HostView>();
  private agentMap = new Map<
    string,
    AgentRow & { asOf: Partial<Record<AgentField, number>> }
  >();
  private items = new Map<string, Item>();
  private marks = new Map<string, Marks>();
  private entries: TailEntry[] = [];
  private sources = new Map<string, { lastAt?: number; endedAt?: number }>();
  private newest?: number;
  private total = { lines: 0, malformed: 0, duplicates: 0 };

  // Omit `receivedAt` for lines read back from disk at start: they are old
  // evidence, so they never make the view live.
  ingest(text: string, source: string, receivedAt?: number) {
    this.total.lines++;
    const state = this.sources.get(source);
    this.sources.set(source, {
      lastAt: receivedAt ?? state?.lastAt,
      endedAt: state?.endedAt,
    });
    const o = parseLine(text);
    if (o.type === "malformed") {
      this.total.malformed++;
      this.push({
        event: "malformed",
        text: `malformed line: ${text.slice(0, 80)}`,
        source,
      });
      return;
    }
    if (o.key !== undefined) {
      if (this.seen.has(o.key)) {
        this.total.duplicates++;
        return;
      }
      this.remember(o.key);
    }
    if (o.t !== undefined && (this.newest === undefined || o.t > this.newest))
      this.newest = o.t;
    this.apply(o);
    this.push({
      t: o.t,
      host: o.host,
      event: o.event,
      text: describe(o),
      source,
    });
  }

  end(source: string, at: number) {
    const state = this.sources.get(source);
    this.sources.set(source, { lastAt: state?.lastAt, endedAt: at });
  }

  hosts(): HostView[] {
    return [...this.hostMap.values()]
      .sort((a, b) => (a.host < b.host ? -1 : a.host > b.host ? 1 : 0))
      .map((h) => ({ ...h, trend: [...h.trend] }));
  }

  agents(): AgentRow[] {
    return [...this.agentMap.values()]
      .sort((a, b) => compare(a.agent, b.agent) || compare(a.host, b.host))
      .map(({ asOf: _, ...row }) => row);
  }

  // Every item, lowest id first. Ids sort by run as text, then seq.
  inbox(now: number, overdueAfter = OVERDUE_AFTER_MS): ItemView[] {
    return [...this.items.values()]
      .sort((a, b) => compare(a.run, b.run) || a.seq - b.seq)
      .map(({ run: _r, seq: _s, ...item }) => {
        const marks = this.marks.get(item.id);
        const acked = marks?.acked ?? false;
        const deferredUntil = marks?.defer?.until ?? 0;
        const waited = now - Math.max(item.raisedAt ?? now, deferredUntil);
        const overdue: Overdue = marks?.overdue
          ? "observed"
          : !acked && deferredUntil <= now && waited >= overdueAfter
            ? "derived"
            : "no";
        return { ...item, acked, deferredUntil, overdue };
      });
  }

  // Items that need attention now: unacked and not deferred.
  open(now: number) {
    return this.inbox(now).filter((i) => !i.acked && i.deferredUntil <= now);
  }

  // The newest entries first.
  tail(n: number) {
    return this.entries.slice(-n).reverse();
  }

  counts() {
    return { ...this.total, sources: this.sources.size };
  }

  freshness(now: number): Freshness {
    const sources = [...this.sources.values()];
    if (sources.length === 0) return { state: "waiting" };
    const arrivals = sources.flatMap((s) =>
      s.lastAt === undefined ? [] : [s.lastAt],
    );
    const lastAt = arrivals.length ? Math.max(...arrivals) : undefined;
    const open = sources.filter((s) => s.endedAt === undefined);
    const live = open.some(
      (s) => s.lastAt !== undefined && now - s.lastAt <= LIVE_WITHIN_MS,
    );
    return {
      state:
        open.length === 0
          ? "ended"
          : live
            ? "live"
            : lastAt === undefined
              ? "backfill"
              : "quiet",
      sinceLine: lastAt === undefined ? undefined : now - lastAt,
      sinceEvent: this.newest === undefined ? undefined : now - this.newest,
      newest: this.newest,
    };
  }

  private remember(key: string) {
    this.seen.add(key);
    this.seenOrder.push(key);
    if (this.seenOrder.length > SEEN) this.seen.delete(this.seenOrder.shift()!);
  }

  private push(entry: TailEntry) {
    this.entries.push(entry);
    if (this.entries.length > TAIL) this.entries.shift();
  }

  private host(name = "unknown") {
    let host = this.hostMap.get(name);
    if (host === undefined) {
      host = { host: name, trend: [] };
      this.hostMap.set(name, host);
    }
    return host;
  }

  private apply(o: Observation) {
    const newer = (old?: { t?: number }) =>
      old === undefined || (o.t ?? 0) >= (old.t ?? 0);
    switch (o.type) {
      case "capacity": {
        const host = this.host(o.host);
        const {
          type: _,
          event: _e,
          key: _k,
          forwarded: _f,
          host: _h,
          ...sample
        } = o;
        if (newer(host.capacity)) host.capacity = sample;
        if (o.t !== undefined && !host.trend.some((s) => s.t === o.t)) {
          host.trend.push({
            t: o.t,
            state: o.state,
            memUsed:
              o.total && o.headroom !== undefined
                ? 1 - o.headroom / o.total
                : undefined,
            loadPerCore:
              o.load1Milli !== undefined && o.cpus
                ? o.load1Milli / 1000 / o.cpus
                : undefined,
          });
          host.trend.sort((a, b) => a.t - b.t);
          if (host.trend.length > TREND) host.trend.shift();
        }
        return;
      }
      case "disk": {
        const host = this.host(o.host);
        if (newer(host.disk))
          host.disk = {
            state: o.state,
            mount: o.mount,
            usedBasisPoints: o.usedBasisPoints,
            t: o.t,
          };
        return;
      }
      case "docker": {
        const host = this.host(o.host);
        if (newer(host.docker))
          host.docker = {
            used: o.used,
            limit: o.limit,
            containers: o.containers,
            t: o.t,
          };
        return;
      }
      case "agent":
        return this.applyAgent(o);
      case "item":
        if (!this.items.has(o.id))
          this.items.set(o.id, {
            id: o.id,
            run: o.run,
            seq: o.seq,
            kind: o.kind,
            host: o.host,
            agent: o.agent,
            note: o.note,
            raisedAt: o.t,
          });
        return;
      case "mark": {
        // Only marks written on the folded host count; forwarded ones do not.
        // A mark may arrive before its item, so it is kept by id.
        if (o.forwarded) return;
        const marks = this.marks.get(o.item) ?? {
          acked: false,
          overdue: false,
        };
        if (o.mark === "ack") marks.acked = true;
        if (o.mark === "overdue") marks.overdue = true;
        if (
          o.mark === "defer" &&
          (marks.defer === undefined || (o.t ?? 0) >= marks.defer.t)
        )
          marks.defer = { t: o.t ?? 0, until: o.until ?? 0 };
        this.marks.set(o.item, marks);
        return;
      }
    }
  }

  private applyAgent(o: Of<"agent">) {
    const host = o.host ?? "unknown";
    const id = `${host}\u0000${o.agent}`;
    const row = this.agentMap.get(id) ?? {
      agent: o.agent,
      host,
      stale: false,
      asOf: {},
    };
    const t = o.t ?? 0;
    // last_t is the agent's own last line; t on a watcher record is when it was sampled.
    const seen = o.lastT ?? t;
    if (row.lastSeen === undefined || seen > row.lastSeen) row.lastSeen = seen;
    // Each field keeps the time of the record that set it, so partial
    // reports fold to the same row in any arrival order. A field a record
    // omits keeps its older value. What the agent said is ordered by its
    // activity time; staleness, a watcher's judgment, by sampling time.
    const set = <K extends AgentField>(
      field: K,
      value: AgentRow[K] | undefined,
      at: number,
    ) => {
      if (value === undefined || at < (row.asOf[field] ?? -1)) return;
      const fields: AgentRow = row;
      row.asOf[field] = at;
      fields[field] = value;
    };
    set("task", o.task, seen);
    set("phase", o.phase, seen);
    set("pr", o.pr, seen);
    set("head", o.head, seen);
    set("lastStatus", o.lastStatus, seen);
    set(
      "stale",
      o.event === "agent.report"
        ? false
        : (o.stale ?? o.event === "agent.stale"),
      t,
    );
    this.agentMap.set(id, row);
  }
}

function compare(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

const GIB = 1024 ** 3;
export const gib = (bytes: number) => `${(bytes / GIB).toFixed(1)} GiB`;

function describe(o: Observation) {
  switch (o.type) {
    case "capacity":
      return [
        o.headroom !== undefined ? `headroom ${gib(o.headroom)}` : undefined,
        o.load1Milli !== undefined && o.cpus
          ? `load ${(o.load1Milli / 1000 / o.cpus).toFixed(2)}/core`
          : undefined,
        ...o.reasons,
        o.because,
      ]
        .filter(Boolean)
        .join(" · ");
    case "disk":
      return `${o.mount ?? "?"} ${o.usedBasisPoints === undefined ? "?" : Math.round(o.usedBasisPoints / 100)}% used`;
    case "docker":
      return `vm ${o.used === undefined ? "?" : gib(o.used)} of ${o.limit === undefined ? "?" : gib(o.limit)} · ${o.containers} containers`;
    case "agent":
      return [
        o.agent,
        o.phase,
        o.task,
        o.pr === undefined ? undefined : `#${o.pr}`,
        o.head,
      ]
        .filter(Boolean)
        .join(" ");
    case "item":
      return `${o.kind} ${o.agent ?? ""} ${o.id}`.replace(/\s+/g, " ");
    case "mark":
      return o.item;
    case "history":
      return o.inner;
    case "other":
      return o.summary;
  }
}
