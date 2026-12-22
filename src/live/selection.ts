// Move the selected inbox row. Selecting is observational: it only
// changes which `crowd-control ack` command the view displays.
export function moveSelection(selected: number, key: string, count: number) {
  const step =
    key === "j" || key === "down" ? 1 : key === "k" || key === "up" ? -1 : 0;
  return Math.max(0, Math.min(count - 1, selected + step));
}
