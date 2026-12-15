---
title: Supervising delivery in Baton
summary: See what finished, what needs attention and what can happen next without leaving the operation.
type: explanation
visibility: public
created: 2026-12-14T18:52:00+00:00
---

# Supervising delivery in Baton

A solo developer should be able to look away, return and recognize the state
of an operation before reading a transcript. The first test is three
changes to HEXAGON. A green check on one task means its pull request merged.
The operation earns a full green bar only after all three merges.

## The first glance

Keep the goal, operation identity, source, elapsed time, merge count,
active workers, outstanding decisions and next action in view. Give every
color a text or shape equivalent. Show unknown worker activity explicitly.
An observer that stopped receiving evidence must lose its live indicator
even if the screen still redraws.

A stepper summarizes checkpoints already supported by evidence. The execution
graph shows parallel obligations and repeated attempts. A progress bar counts
completed items. It makes no prediction about remaining time.

## Follow one task

Selecting a task is observational. Switching views keeps that selection.
Table 1 defines the question each view answers.

| View | Question |
| --- | --- |
| Overview | What is moving and where do I need to act? |
| Plan | Which product goal does this work serve? |
| Tasks | What must finish first and what becomes eligible next? |
| Execution | Which attempts and gates explain this task's state? |
| Timeline | Which recorded intervals overlap and where is time unobserved? |
| Evidence | What supports this claim and how can I check it? |
| Tokens | How much observed usage went to writers and pooled reviews? |

_Table 1. Each view keeps the same operation and selected task._

Preserve superseded attempts. Treat a review receipt, merge permission and
a successful merge as three separate observations. A missing token count is
unknown. A rate-limited reviewer has supplied no verdict.

## A recovery test

Freeze the interface before dispatch. Record suggestions separately.
Stop the coordinator while work remains outstanding. A new process should
need only the operation identity to reconstruct outstanding obligations,
verify external effects and resume authorized work. If an effect is
uncertain, reconcile it before retrying.

Count manual transitions, duplicate effects, lost attempts, missing usage
and unexplained waits. Test comprehension before revealing the underlying
record. Ask the operator what finished, what is happening, what comes next
and whether a decision is needed. Compare each answer with evidence and
record how long recognition took.

## Boundaries

Baton owns operation identity, attempts, reconciliation and presentation.
It accepts plans, scheduler decisions, evidence and policy through replaceable
ports. Tool implementations belong outside the decision logic. A claim
extracted from conversation can guide inspection. It cannot grant authority.

The prototype is read-only. Passing the walkthrough does not establish
autonomous delivery or recovery.

## Offline experiments

[Counterpoint, RFC 0001](rfcs/0001-counterpoint.md) asks whether an agent can evaluate several proposals from one starting point while retaining a separate decision about which change to apply. [ADR 0001](adr/0001-counterpoint-study.md) authorizes the study and defers journal selection.

[Counterpoint Study 3, RFC 0002](rfcs/0002-evidence-sufficiency.md) tests when an observer has enough evidence to stop exploring or verify a decision. [ADR 0002](adr/0002-evidence-sufficiency.md) records the owner’s approval and three amendments.

[The claims lawpack design, RFC 0003](rfcs/0003-claims-lawpack.md) describes how Wesley, Ambyte and Echo could support programmable orchestration and independently verifiable claims.

[ADR 0003](adr/0003-claims-lawpack.md) approves the design only. The [offline pilot](rfcs/0003-pilot.md) cleared [Gate 0](../experiments/counterpoint/reconciliation.md) for two vectors and authorized generation only. [Gate 1](../experiments/counterpoint/generation/README.md) stopped at lawpack authoring.
