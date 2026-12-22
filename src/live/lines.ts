// Split JSON Lines text. A last line without its newline may still be
// growing, so it stays in `rest` until the newline arrives.
export function split(rest: string, chunk: string) {
  const parts = (rest + chunk).split("\n");
  const tail = parts.pop() ?? "";
  const lines = parts
    .map((line) => (line.endsWith("\r") ? line.slice(0, -1) : line))
    .filter((line) => line.length > 0);
  return { lines, rest: tail };
}
