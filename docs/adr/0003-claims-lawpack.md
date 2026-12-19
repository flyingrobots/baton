---
title: "ADR 0003 — Approve the claims lawpack design"
summary: Separate shared structure, executable behavior, observer judgments and authority over coordinator succession.
type: decision
visibility: public
status: accepted
created: 2026-12-15T12:59:26Z
---

# ADR 0003 — Approve the claims lawpack design

On 2026-12-15 the owner approved the architectural direction of [RFC 0003](../rfcs/0003-claims-lawpack.md). Implementation remains unauthorized. The [pilot proposal](../rfcs/0003-pilot.md) awaits a separate decision.

## Context

Two programs can accept identical inputs yet produce different effects. Two observers can read the same history and legitimately reach different local conclusions. A coordinator that proposes its own replacement has a further conflict of interest if it can set the terms of the comparison.

## Decision

The application owns its structural contract in GraphQL SDL. Wesley projects that contract through its IR into Ambyte lawpack declarations and typed Rust and TypeScript interfaces. Reviewed Ambyte operations, applicable laws and independently authored behavioral expectations complete the semantic contract. Preserve an independent oracle even where all generated clients agree.

Echo admits programs and executes typed WARP rewrites. Each assertion occurrence has an identity distinct from the proposition it expresses. Keep reports, provenance, judgments and authority independently addressable. Repetition alone supplies no corroboration. A claim about a grant confers no power.

Scope inconsistency to the proposition and rule in question. An observer can establish that two incompatible reports exist while the outcome remains inconsistent. Every consequential policy must declare its required evidence domain independently of the caller. A narrower view cannot discharge a broader obligation.

Freeze the incumbent evaluation policy or a separately authorized substitute before comparing coordinators. The candidate cannot set its installation authority, criteria, obligations, evidence requirements or admission rules. Preserve the incumbent until a separate grant binds the selected program and basis. Simulation must have no live effects.

## Scheduling clarification

Counterpoint owns alternatives, comparison and stopping obligations. SLAPS alone chooses the next eligible evaluation. A disclosed evidence gap can motivate a new obligation. Baton checks authorization and resources before dispatch. Execution order cannot revise the authoritative comparison order. [RFC 0003](../rfcs/0003-claims-lawpack.md#scheduling-the-pursuit-of-evidence) illustrates the tie rule.

## Consequences

Require sequential gates for compatibility, generation, native execution, observer judgments, independent verification and recovery. Preserve failures with the responsible project and halt dependent work. Substituting a backend or relaxing a pin invalidates the demonstration. A programmable Baton needs its own RFC after the pilot.

All [Study 3 restrictions](0002-evidence-sufficiency.md) remain in force. This decision authorizes no implementation, pin refresh, compiler or runtime modification, live execution, production integration or adoption. Keep Baton issues 11 and 14 open.
