import { expect, test } from "bun:test";
import { openClaims, parseClaim } from "./claim";
test("each parsed constructor lives in the materialized WARP graph", async () => {
  const graph = await openClaims();
  const text = "at(2,all(C=1,not(active=true),if(A=3,any(B=2,D=0))))";
  const a = await parseClaim(graph, "receipt1", text);
  const b = await parseClaim(graph, "receipt2", text);
  expect(a.root).not.toBe(b.root);
  const edges = await graph.getEdges();
  expect(edges.filter((e) => e.label === "claim_child")).toHaveLength(18);
  expect(edges.filter((e) => e.label === "anchors")).toHaveLength(2);
  expect(await graph.getNodeProps(a.root)).toMatchObject({
    kind: "scope",
    tick: 2,
  });
  expect(await graph.getNodeProps(a.root + "/body/item:0")).toMatchObject({
    type: "baton.claims@1.Atom",
    kind: "atom",
    predicate: "C",
    value: 1,
  });
  expect(
    edges
      .filter((e) => e.from === a.root + "/body")
      .map((e) => e.props?.ordinal)
      .sort(),
  ).toEqual([0, 1, 2]);
  expect(edges.some((e) => e.props?.role === "condition")).toBe(true);
  expect(
    edges.some((e) => e.props?.role === "body" && e.from.endsWith("item:2")),
  ).toBe(true);
  await expect(parseClaim(graph, "receipt1", "C=2")).rejects.toThrow();
  await expect(parseClaim(graph, "bad", "all(A=1,)")).rejects.toThrow();
  expect(await graph.getNodes()).toHaveLength(22);
});
test("Ambyte rejects invalid input before commit", async () => {
  const graph = await openClaims();
  for (const source of [
    "at(4294967296,C=1)",
    "X=4294967296",
    'X="' + "z".repeat(129) + '"',
    'X="\\ud800"',
  ]) {
    await expect(parseClaim(graph, "bad", source)).rejects.toThrow();
  }
  expect(await graph.getNodes()).toHaveLength(0);
});
