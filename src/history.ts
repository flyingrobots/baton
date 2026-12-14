import type { Job } from "./replay";

export const commits: Record<
  string,
  { subject: string; topic: string; diff: string; index: boolean }
> = {
  "4379789": {
    subject: "docs: specify the Law IV rule catalog and import evidence",
    topic: "rule-catalog",
    diff: "+101 −0",
    index: true,
  },
  ee0f4d5: {
    subject: "docs: define the version 1 HEXAGON project policy",
    topic: "project-policy",
    diff: "+104 −0",
    index: true,
  },
  fa79ba8: {
    subject: "docs: specify replayable architecture facts v1",
    topic: "architecture-facts",
    diff: "+127 −0",
    index: true,
  },
  c390dc9: {
    subject: "docs: distinguish source coverage from rule evidence",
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
