import schema from "./schema.json";
import type { Graph, Patch } from "./warp-host.mjs";
export { openClaims } from "./warp-host.mjs";
type Scalar = string | number | boolean;
type Fields = Record<string, Scalar>;
function check(ok: unknown): asserts ok {
  if (!ok) throw new Error("invalid claim or Ambyte type");
}
function scalar(type: string, v: Scalar): void {
  if (type === "baton.claims@1.Literal")
    return scalar(
      typeof v === "string"
        ? schema.Literal.cases.Text
        : typeof v === "number"
          ? schema.Literal.cases.Natural
          : schema.Literal.cases.Flag,
      v,
    );
  const max = /^String<max=(\d+),canonical=raw-utf8>$/.exec(type);
  check(
    max
      ? typeof v === "string" &&
          v.isWellFormed() &&
          Array.from(v).length <= Number(max[1])
      : type === "Bool"
        ? typeof v === "boolean"
        : type === "U32" &&
          typeof v === "number" &&
          Number.isInteger(v) &&
          v >= 0 &&
          v <= 4294967295,
  );
}
function record(ref: string | null, payload: Fields) {
  const entry = Object.entries(schema).find(
    ([name]) => ref === "baton.claims@1." + name,
  )?.[1];
  if (ref === null) {
    check(!Object.keys(payload).length);
    return;
  }
  check(entry && "fields" in entry);
  check(Object.keys(entry.fields).length === Object.keys(payload).length);
  for (const [key, type] of Object.entries(entry.fields)) {
    const v = payload[key];
    check(v !== undefined);
    scalar(type, v);
  }
}

export function appendClaim(patch: Patch, source: string, text: string) {
  check(/^[a-zA-Z0-9_-]+$/.test(source) && text.length <= 4096);
  const occurrence = "occ:" + source,
    root = occurrence + "/root";
  let cursor = 0,
    count = 0;
  function take(pattern: RegExp) {
    const s = pattern.exec(text.slice(cursor))?.[0];
    check(s);
    cursor += s.length;
    return s;
  }
  function node(
    id: string,
    kind: keyof typeof schema.Syntax.cases | "Occurrence",
    fields: Fields,
  ) {
    record(
      kind === "Occurrence"
        ? schema.Node.cases.Occurrence
        : schema.Syntax.cases[kind],
      fields,
    );
    patch.addNode(id);
    const type =
      kind === "Occurrence"
        ? schema.Node.cases.Occurrence
        : (schema.Syntax.cases[kind] ?? schema.Node.cases.Syntax + "::" + kind);
    patch.setProperty(id, "type", type);
    patch.setProperty(id, "kind", kind.toLowerCase());
    for (const [key, v] of Object.entries(fields))
      patch.setProperty(id, key, v);
  }
  function parse(id: string, depth: number) {
    check(depth <= 24 && ++count <= 128);
    const tag = take(/^[A-Za-z][A-Za-z0-9_]*/);
    if (text[cursor] === "=") {
      cursor++;
      const value: unknown = JSON.parse(
        take(/^(?:"(?:[^"\\]|\\.)*"|true|false|0|[1-9]\d*)/),
      );
      check(
        typeof value === "boolean" ||
          typeof value === "string" ||
          typeof value === "number",
      );
      node(id, "Atom", { predicate: tag, value });
      return;
    }
    take(/^\(/);
    function child(
      kind: "Body" | "Condition" | "Item" | "Option",
      ordinal?: number,
    ) {
      const role = kind.toLowerCase(),
        to = id + "/" + role + (ordinal === undefined ? "" : ":" + ordinal);
      record(
        schema.Edge.cases[kind],
        ordinal === undefined
          ? { parent: id, child: to }
          : { parent: id, child: to, ordinal },
      );
      parse(to, depth + 1);
      patch.addEdge(id, to, "claim_child");
      patch.setEdgeProperty(
        id,
        to,
        "claim_child",
        "type",
        schema.Edge.cases[kind],
      );
      patch.setEdgeProperty(id, to, "claim_child", "role", role);
      if (ordinal !== undefined)
        patch.setEdgeProperty(id, to, "claim_child", "ordinal", ordinal);
    }
    if (tag === "all" || tag === "any") {
      node(id, tag === "all" ? "Group" : "Alternative", {});
      let i = 0;
      do {
        if (i) cursor++;
        child(tag === "all" ? "Item" : "Option", i++);
      } while (text[cursor] === ",");
      check(i >= 2);
    } else {
      if (tag === "at") {
        node(id, "Scope", { tick: Number(take(/^\d+/)) });
        take(/^,/);
      } else if (tag === "if") {
        node(id, "Guard", {});
        child("Condition");
        take(/^,/);
      } else {
        check(tag === "not");
        node(id, "Negation", {});
      }
      child("Body");
    }
    take(/^\)/);
  }
  node(occurrence, "Occurrence", { source });
  parse(root, 0);
  check(cursor === text.length);
  record(schema.Edge.cases.Anchors, { occurrence, root });
  patch.addEdge(occurrence, root, "anchors");
  patch.setEdgeProperty(
    occurrence,
    root,
    "anchors",
    "type",
    schema.Edge.cases.Anchors,
  );
  return { occurrence, root };
}

export async function parseClaim(graph: Graph, source: string, text: string) {
  check(!(await graph.getNodes()).includes("occ:" + source));
  const patch = await graph.createPatch();
  const refs = appendClaim(patch, source, text);
  await patch.commit();
  await graph.materialize();
  return refs;
}
