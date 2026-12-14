import { jobs } from "./replay";

const pool = 772;
const writers = jobs.reduce((n, j) => n + j.writerK, 0);
const total = pool + writers;
const amount = (k: number) => "~" + k.toLocaleString("en-US") + "k";
const share = (k: number) =>
  amount(k) + "  " + ((100 * k) / total).toFixed(1) + "%";

// Allocate consecutive bands from rounded cumulative totals, so neither
// split gains or loses a row. Review tokens have no per-task breakdown.
export function tokenFlow(
  width: number,
  index: number,
  paint: (review: boolean, text: string) => string,
) {
  const wide = width >= 75;
  const out = [
    "Observed token usage · partial",
    "Total " + amount(total) + " · 100%",
    "Includes cached input",
    "Other usage unknown",
    "",
  ];
  if (wide)
    out.splice(
      0,
      3,
      "Observed token usage · partial · includes cached input",
      "Total " + amount(total) + " · 100%",
    );
  if (!wide) out.push("Writers " + share(writers));
  const height = wide ? 18 : 15;
  const boundary = (k: number) => Math.round((height * k) / total);
  const split = boundary(writers);
  const spacing = wide ? Math.min(22, Math.floor((width - 68) / 2)) : 4;
  const stream = (length: number) => "━".repeat(length);
  let cumulative = 0;
  for (const [i, job] of jobs.entries()) {
    const start = boundary(cumulative);
    cumulative += job.writerK;
    const end = boundary(cumulative);
    for (let y = start; y < end; y++) {
      const mid = Math.floor((start + end - 1) / 2);
      const label = (i === index ? "› " : "  ") + "#" + job.id;
      const task = wide
        ? label + " " + job.name.padEnd(18) + " " + share(job.writerK)
        : label + " " + share(job.writerK);
      const center = Math.floor(split / 2);
      const group = wide
        ? (y === center ? "Writers " + share(writers) : "").padEnd(23)
        : "";
      const tail =
        y === mid ? "▶" + task : y === start ? "┓" : y === end - 1 ? "┛" : "┃";
      out.push(
        paint(false, "▐" + stream(spacing) + "▌") +
          group +
          paint(false, "▐" + stream(spacing) + tail),
      );
    }
  }

  for (let y = split; y < height; y++) {
    const label =
      y === Math.floor((split + height) / 2)
        ? "▶ Pooled reviews " + share(pool)
        : "┃";
    out.push(paint(true, "▐" + stream(spacing)) + label);
  }
  return out;
}
