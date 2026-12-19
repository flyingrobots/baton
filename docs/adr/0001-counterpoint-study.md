---
title: "ADR 0001 — Authorize the offline Counterpoint study"
summary: Separate the feasibility of speculation, shared reasoning and Echo from the decision to deploy them.
type: decision
visibility: public
status: accepted
created: 2026-12-15T11:35:00Z
---

# ADR 0001 — Authorize the offline Counterpoint study

James Ross authorized the bounded study in [RFC 0001](../rfcs/0001-counterpoint.md) with amendments on 2026-12-15. The decision covers an experiment only. Journal adoption requires another owner decision based on evidence.

## Context

The first fixture already puts the best answer first. It measures extra work but cannot distinguish parallel exploration from stopping at the first passing alternative. A separate problem arises when two valid requests compete to change one target. One claim per request cannot prevent two different winners.

## Decision

Freeze the ten cases, rubric and three strategies before measuring them. Compare acceptable outcomes, cost at equivalent quality and recovery independently. Enforce one durable promotion slot per operation. Uncertainty consumes the slot until reconciliation proves both absence of effect and exclusion of every earlier writer.

Report best acceptable selections under an independent rubric alongside acceptance. Use total CPU time for the additive cost threshold. Account separately for retrospective grading, elapsed time, memory, storage and inference. The first measurements preceded these clarifications. Preserve them and freeze the rubric before repeating the comparison.

The engineering ceiling is 24 hours with a checkpoint at hour eight. Use only recorded proposals, static peripheral inputs and disposable single-file targets. Permit at most three concurrent attempts, 2 GiB aggregate memory and 1 GiB temporary storage per operation. Allow no network, new inference, live repository operations, automatic merges, production enforcement, compiler edits or runtime edits. These limits apply to the study.

Use the [experimental protocol](../rfcs/0001-counterpoint.md#experiment) for repetitions, thresholds and stop conditions. Keep Baton issues 11 and 14 open. A failed compiler gate ends only the Echo arm. Zero unauthorized effects, duplicate promotions and historical replay disagreements are required.

## Consequences

Table 1 records the options available at the next owner review. Passing a threshold alone cannot authorize a deployment.

| Speculation | Echo | Option for owner review |
| --- | --- | --- |
| Useful | Meets requirements | Consider Echo behind the Baton port. |
| Useful | Too expensive or unavailable | Keep the reference implementation for further study. |
| Little benefit | Improves recovery | Consider Echo independently of speculation. |
| Little benefit | Little benefit | Retain the recovery cases and retire the experiment. |

_Table 1. The delivery strategy and the journal can earn separate decisions._

Missing evidence remains undecided. Preserve failed cases, raw observations and the reasons an arm stopped.
