import { appendClaim, openClaims } from "./claim";
import { tmpdir } from "node:os";
import { join } from "node:path";
const input: unknown = await Bun.file(join(tmpdir(), "request")).json();
if (!Array.isArray(input) || input.length > 256)
  throw new Error("bounded batch required");
const graph = await openClaims();
const patch = await graph.createPatch();
const seen = new Set<string>();
for (const request of input) {
  if (!Array.isArray(request) || request.length !== 2)
    throw new Error("source pair required");
  const [source, text]: unknown[] = request;
  if (
    typeof source !== "string" ||
    typeof text !== "string" ||
    seen.has(source)
  )
    throw new Error("invalid or duplicate source");
  seen.add(source);
  appendClaim(patch, source, text);
}
await patch.commit();
await graph.materialize();
const edges = await graph.getEdges();
for (const id of await graph.getNodes()) {
  console.log(JSON.stringify(["node", id, await graph.getNodeProps(id)]));
}
for (const { from, to, label, props } of edges) {
  console.log(JSON.stringify(["edge", from, to, label, props ?? {}]));
}
