import type { Job } from "./replay";

export const commits: Record<
  string,
  {
    sha: string;
    author: string;
    date: string;
    message: string;
    topic: string;
    diff: string;
    index: boolean;
  }
> = {
  "4379789": {
    sha: "4379789e600353745c76adc5916e2a1085992693",
    author: "James Ross <james@flyingrobots.dev>",
    date: "Mon Dec 14 10:25:31 2026 -0800",
    message:
      "docs: specify the Law IV rule catalog and import evidence\n\nDocumentation only for flyingrobots/hexagon#2. Agent-written, pending human review. Checked the JSON examples in memory and ran the local documentation workflow checks.\n\nAgent-Session: BB88EDE1-D30E-453B-8CDC-0797CD547460\nAgent-Tool: Codex",
    topic: "rule-catalog",
    diff: "+101 −0",
    index: true,
  },
  ee0f4d5: {
    sha: "ee0f4d5494cbc24ea3271bb74d1a6087a4a53afb",
    author: "James Ross <james@flyingrobots.dev>",
    date: "Mon Dec 14 10:25:41 2026 -0800",
    message:
      "docs: define the version 1 HEXAGON project policy\n\nDocument direct import restrictions, relative globs and rejection of invalid policies for flyingrobots/hexagon#3. Documentation only. Agent-written and awaiting human review.\n\nAgent-Session: BB88EDE1-D30E-453B-8CDC-0797CD547460\nAgent-Tool: Codex",
    topic: "project-policy",
    diff: "+104 −0",
    index: true,
  },
  fa79ba8: {
    sha: "fa79ba8181da786a39bfe4d4894585acf9e269be",
    author: "James Ross <james@flyingrobots.dev>",
    date: "Mon Dec 14 10:25:59 2026 -0800",
    message:
      "docs: specify replayable architecture facts v1\n\nDocumentation only for flyingrobots/hexagon#4. Define source identities, byte spans and coverage for direct imports. Include valid Rust and TypeScript facts and an unsupported version. Agent-written documentation awaits human review.\n\nAgent-Session: BB88EDE1-D30E-453B-8CDC-0797CD547460\nAgent-Tool: Codex",
    topic: "architecture-facts",
    diff: "+127 −0",
    index: true,
  },
  c390dc9: {
    sha: "c390dc9251947b3f21829c5334bdcba0ed482348",
    author: "James Ross <james@flyingrobots.dev>",
    date: "Mon Dec 14 10:28:15 2026 -0800",
    message:
      "docs: distinguish source coverage from rule evidence\n\nAgent-Session: BB88EDE1-D30E-453B-8CDC-0797CD547460\nAgent-Tool: Codex",
    topic: "architecture-facts",
    diff: "+8 −4",
    index: false,
  },
};

// Evidence time uses the recorded revision of mutable comments.
export const records = [
  {
    at: 280,
    head: "fa79ba8",
    source: 7709593139,
    text: "Independent review · A resolved import could falsely pass with an unclassified endpoint.",
  },
  {
    at: 280,
    head: "c390dc9",
    source: 7709593139,
    text: "Repair · Require both endpoints to be classified. Added a counterexample.",
  },
  {
    at: 288,
    head: "c390dc9",
    source: 7709474255,
    text: "CodeRabbit · rate limited, no verdict",
  },
  {
    at: 366,
    head: "c390dc9",
    source: 7709632445,
    text: "Baker Street · READY · 0 open findings",
  },
  {
    at: 390,
    head: "c390dc9",
    source: 7709554427,
    text: "Codex · completed, no code findings",
  },
];
export function observations(
  visible: Job["attempts"],
  time: number,
  reviewed: boolean,
) {
  return records.filter(
    (r) =>
      r.at <= time &&
      visible.some((a) => a.head === r.head) &&
      (r.source !== 7709632445 || reviewed),
  );
}
