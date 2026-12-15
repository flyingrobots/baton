// The narrow host port exercised by the in-memory integration tests.
type Field = string | number | boolean;
type Props = Readonly<Record<string, Field>>;
export interface Patch {
  addNode(id: string): void;
  setProperty(id: string, key: string, value: Field): void;
  addEdge(from: string, to: string, label: string): void;
  setEdgeProperty(
    from: string,
    to: string,
    label: string,
    key: string,
    value: Field,
  ): void;
  commit(): Promise<unknown>;
}
export interface Graph {
  createPatch(): Promise<Patch>;
  materialize(): Promise<unknown>;
  getNodes(): Promise<readonly string[]>;
  getNodeProps(id: string): Promise<Props | null>;
  getEdges(): Promise<
    readonly { from: string; to: string; label: string; props?: Props }[]
  >;
}
export function openClaims(): Promise<Graph>;
