// Parse one Parley-vous history line into the facts the live view uses.
// Unknown events stay visible in the event tail. Nothing here reads a clock.

type Json = { [key: string]: unknown };

export type Envelope = {
  event: string;
  t?: number;
  host?: string;
  // `<run>:<seq>` identifies a Parley-vous line (spec §1.3).
  key?: string;
  // A line that a `watch --remote` forwarded from another host.
  forwarded: boolean;
};

export type CapacityState = "ok" | "tight" | "overloaded";
export type DiskState = "ok" | "pressure" | "critical";

export type Observation = Envelope &
  (
    | {
        type: "capacity";
        state: CapacityState;
        cpus?: number;
        total?: number;
        headroom?: number;
        load1Milli?: number;
        swapUsed?: number;
        swapTotal?: number;
        dockerVm?: number;
        pressure?: string;
        reasons: string[];
        because?: string;
      }
    | {
        type: "disk";
        state: DiskState;
        mount?: string;
        usedBasisPoints?: number;
      }
    | {
        type: "docker";
        used?: number;
        limit?: number;
        containers: number;
      }
    | {
        type: "agent";
        agent: string;
        task?: string;
        phase?: string;
        pr?: number;
        head?: string;
        lastT?: number;
        lastStatus?: number;
        stale?: boolean;
      }
    | {
        type: "item";
        id: string;
        run: string;
        seq: number;
        kind: string;
        agent?: string;
        note?: string;
      }
    | {
        type: "mark";
        mark: "ack" | "defer" | "overdue";
        item: string;
        until?: number;
      }
    | { type: "history"; inner: string }
    | { type: "other"; summary: string }
  );

export type Malformed = { type: "malformed"; text: string };

const str = (o: Json, k: string) =>
  typeof o[k] === "string" && o[k] !== "" ? (o[k] as string) : undefined;
const num = (o: Json, k: string) =>
  typeof o[k] === "number" && Number.isFinite(o[k])
    ? (o[k] as number)
    : undefined;
const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const schemaId = (o: Json) =>
  isObject(o._schema) ? str(o._schema, "id") : undefined;

const CAPACITY = new Set(["ok", "tight", "overloaded"]);
const DISK = new Set(["ok", "pressure", "critical"]);
const ATTENTION_MARKS = {
  "attention.ack": "ack",
  "attention.defer": "defer",
  "attention.overdue": "overdue",
} as const;

export function parseLine(text: string): Observation | Malformed {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { type: "malformed", text };
  }
  if (!isObject(value) || str(value, "event") === undefined)
    return { type: "malformed", text };
  return classify(value);
}

function envelope(o: Json): Envelope {
  const run = str(o, "run");
  const seq = num(o, "seq");
  return {
    event: str(o, "event")!,
    t: num(o, "t"),
    host: str(o, "host"),
    key: run !== undefined && seq !== undefined ? `${run}:${seq}` : undefined,
    forwarded: str(o, "remote_run") !== undefined,
  };
}

function classify(o: Json): Observation {
  const env = envelope(o);
  const { event } = env;
  const [family, suffix] = [
    event.split(".")[0],
    event.slice(event.indexOf(".") + 1),
  ];
  if (family === "capacity" && CAPACITY.has(suffix))
    return {
      ...env,
      type: "capacity",
      state: suffix as CapacityState,
      cpus: num(o, "cpus"),
      total: num(o, "total_bytes"),
      headroom: num(o, "headroom_bytes"),
      load1Milli: num(o, "load1_milli"),
      swapUsed: num(o, "swap_used_bytes"),
      swapTotal: num(o, "swap_total_bytes"),
      dockerVm: num(o, "docker_vm_bytes"),
      pressure: str(o, "pressure"),
      reasons: Array.isArray(o.reasons)
        ? o.reasons.flatMap((r) =>
            isObject(r) && str(r, "code") ? [str(r, "code")!] : [],
          )
        : [],
      because: str(o, "because"),
    };
  if (family === "disk" && DISK.has(suffix)) {
    const volumes = Array.isArray(o.volumes) ? o.volumes.filter(isObject) : [];
    const worst = volumes.reduce<Json | undefined>(
      (w, v) =>
        w === undefined ||
        (num(v, "used_basis_points") ?? 0) > (num(w, "used_basis_points") ?? 0)
          ? v
          : w,
      undefined,
    );
    return {
      ...env,
      type: "disk",
      state: suffix as DiskState,
      mount: worst && str(worst, "mount"),
      usedBasisPoints: worst && num(worst, "used_basis_points"),
    };
  }
  if (event === "docker.containers")
    return {
      ...env,
      type: "docker",
      used: num(o, "vm_used_bytes"),
      limit: num(o, "vm_limit_bytes"),
      containers: Array.isArray(o.containers) ? o.containers.length : 0,
    };
  if (
    (event === "agent.report" ||
      event === "agent.state" ||
      event === "agent.stale") &&
    str(o, "agent")
  )
    return {
      ...env,
      type: "agent",
      agent: str(o, "agent")!,
      task: str(o, "task"),
      phase: str(o, "phase"),
      pr: num(o, "pr"),
      head: str(o, "head"),
      lastT: num(o, "last_t"),
      lastStatus: num(o, "last_status"),
      stale: typeof o.stale === "boolean" ? o.stale : undefined,
    };
  if (schemaId(o) === "crowd-control.attention") {
    if (event === "attention.item") {
      // An item's id is the (run, seq) of the line that raised it; a
      // forwarded line keeps the original in remote_run and remote_seq.
      const run = env.forwarded ? str(o, "remote_run") : str(o, "run");
      const seq = env.forwarded ? num(o, "remote_seq") : num(o, "seq");
      const kind = str(o, "kind");
      if (run !== undefined && seq !== undefined && kind !== undefined)
        return {
          ...env,
          type: "item",
          id: `${run}:${seq}`,
          run,
          seq,
          kind,
          agent: str(o, "agent"),
          note: str(o, "note"),
        };
    }
    const mark = ATTENTION_MARKS[event as keyof typeof ATTENTION_MARKS];
    if (mark !== undefined && str(o, "item"))
      return {
        ...env,
        type: "mark",
        mark,
        item: str(o, "item")!,
        until: num(o, "until_ms"),
      };
  }
  if (event === "history.line" && isObject(o.line)) {
    const line = o.line;
    const inner = [str(line, "tool"), str(line, "event") ?? "line"]
      .filter(Boolean)
      .join(" ");
    return { ...env, type: "history", inner };
  }
  return { ...env, type: "other", summary: summarize(o) };
}

function summarize(o: Json) {
  const total = isObject(o.total) ? o.total : undefined;
  const parts = [
    total && num(total, "rss_bytes") !== undefined
      ? `rss ${(num(total, "rss_bytes")! / 1024 ** 3).toFixed(1)} GiB · ${num(total, "processes") ?? "?"} processes · cpu ${num(total, "cpu_percent") ?? "?"}%`
      : undefined,
    str(o, "tool"),
    str(o, "name"),
    str(o, "code"),
    str(o, "problem"),
    str(o, "item"),
    typeof o.status === "number" ? `status ${o.status}` : undefined,
    typeof o.start === "boolean" ? (o.start ? "start" : "hold") : undefined,
    str(o, "state"),
  ];
  return parts.filter(Boolean).join(" ");
}
