// Optional maintainer command. The preview reads the checked-in offline result.
import { jobs } from "../src/replay";
const renderer = process.argv[2];
if (!renderer)
  throw new Error("Supply the absolute path to Bijou's seq-gantt-render.ts");
const { renderGanttToSurface } = await import(renderer);
const lines = ["gantt", "  dateFormat YYYY-MM-DD HH:mm:ss"];
function span(label: string, start: number, end: number) {
  const date = new Date(Date.parse("2026-12-14T18:23:38Z") + start * 1000);
  lines.push(
    "    " +
      label +
      " :t" +
      lines.length +
      ", " +
      date.toISOString().slice(0, 19).replace("T", " ") +
      ", " +
      (end - start) +
      "s",
  );
}
for (const j of jobs) {
  lines.push("  section " + j.name);
  span("Task " + j.id + " draft", j.draft, j.attempts[0].commit);
  for (const [i, a] of j.attempts.entries())
    span("Task " + j.id + " CI " + (i + 1), a.start, a.end);
}
const source = lines.join("\n");
const { text } = renderGanttToSurface(source, { width: 74 });
console.log(
  JSON.stringify(
    {
      source,
      chart: text
        .trimEnd()
        .split("\n")
        .filter((s: string) => s.trim()),
    },
    null,
    2,
  ),
);
