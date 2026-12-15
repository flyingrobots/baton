---
title: Counterpoint second study protocol
summary: Test stopping policies, diagnose pinned artifact differences and challenge local recovery independently.
type: decision
visibility: public
created: 2026-12-15T11:51:00Z
---

# Counterpoint second study protocol

The owner accepted [study one](README.md) for investigation only. Retain [ADR 0001](../../docs/adr/0001-counterpoint-study.md) including the eight-hour checkpoint, offline restrictions, zero-tolerance stops and absolute ceilings. Allocate 12 engineering hours to selection, four to diagnosis and eight to recovery. Leave journal adoption and production decisions open.

## Selection

Freeze these rules before generating any proposals. Generate 12 new instances per family and five distinct alternatives per instance with Python Random seed 91217. Shuffle each proposal order once. Use the same ordered prefixes of one, three and five for every policy. Include easy and difficult cases, with at least one first acceptable optimum. Publish the generated inputs without screening outcomes.

Table 1 separates feasibility from the integer loss to minimize. Zero is a proven lower bound. Equal scores tie. No proof may depend on unseen candidates.

| Family | Hard constraint | Quality loss |
| --- | --- | --- |
| Grid route | Unit cardinal steps stay on the grid and reach the destination | Steps beyond Manhattan distance |
| Packing | Each item appears once and every used bin respects capacity | Used bins beyond the ceiling of total size divided by capacity |
| Scheduling | Each job appears once across two machines | Makespan beyond the ceiling of half the total duration |

_Table 1. Bounds can be unattainable. A best available solution can have positive loss._

For every fourth instance in each family declare one proposal ID mandatory before evaluation. Never expand the admitted prefix. Fallback stops at the first technically valid proposal then applies the operator constraint. Preference-first moves an admitted mandatory choice first. Adaptive and exhaustive use the original order, retain the best eligible result and respect the same mandate. Adaptive may stop only on zero loss or a passing mandatory choice, the sole eligible identity. Otherwise exhaust the prefix. Record the stop reason. No heuristics.

Use serial scheduling for all four policies to isolate selection. Run ten paired rounds in randomized cell order with seed 712. Time total process CPU and elapsed time for the same 36 cases per cell, excluding generation, reporting and retrospective scoring. Report median batch CPU per accepted and per best selection, attempts and paired differences at every width. Retrospectively grade all admitted proposals against the same rubric, including skipped ones, outside timing. Count acceptance over 36 and best selections over solvable prefixes. Compare adaptive with exhaustive on every case. No inference, price or agent claim.

## Diagnosis and recovery

Compare the four pinned artifact pairs and their provenance locally. Distinguish encoding, identifiers and semantic evidence. Preserve the compatibility gate. Change neither compiler nor runtime.

Require a durable pre-dispatch state and serialized fencing to establish no effect. Treat every uncertain dispatched write as occupied. Exercise killed workers and fresh readers before and after dispatch, replacement and settlement, including restoration of original bytes and a crash during reconciliation. Preserve the reusable reference harness. Exclude power loss.
