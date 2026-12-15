---
title: "RFC 0001 — Counterpoint"
summary: Evaluate several agent proposals from the same starting state and authorize at most one change.
type: decision
visibility: public
status: accepted
created: 2026-12-15T10:21:04Z
---

# RFC 0001 — Counterpoint

One agent proposes three ways to correct a document. Each gets a private workspace, the same starting bytes and the same tests. Two pass. The operator can inspect either result, choose one or walk away. Until a separate grant authorizes promotion, the original file stays untouched.

## Contents

Read the [decision](#study-authorization) and [execution model](#execution-model) first. The [worked example](#one-task-three-candidates) follows a candidate through [promotion and recovery](#promotion-and-recovery). The [experiment](#experiment) defines how to decide whether the extra machinery pays for itself. The [appendices](#appendices) record alternatives and implementation evidence.

## Study authorization

[ADR 0001](../adr/0001-counterpoint-study.md) authorizes a bounded, offline feasibility study before choosing the journal implementation for Baton. Build the smallest delivery operation that can survive a crash, explain its choices and reproduce its decision without calling a model twice. Compare Echo with an independent reference implementation behind the same Baton interface.

The hypothesis is that sharing observations and one reasoning pass can reduce the marginal cost of evaluating another idea. A stronger claim, that a fork costs only what diverges, requires measurement. Echo currently reconstructs and independently materializes the child graph.[^1] Parallel execution may reduce latency even when total CPU time and memory increase.

Only the offline study is authorized. The study excludes live repositories, network access from candidates, automatic merges, production Axio enforcement and changes to the compiler or runtime. The operator can reject all candidates. An unsuccessful study still yields a reusable recovery test for [Baton’s journal](https://github.com/flyingrobots/baton/issues/3).

## Execution model

Baton owns the operation and its meaning. The term *basis* means the exact evidence against which a proposal was made. A *strand* is a distinct history starting at that basis. A *settlement* records what the system can establish about an attempted external action.

```mermaid
flowchart LR
    Plan[Taskalisk] --> B[Baton]
    B -->|Snapshot| S[SLAPS]
    S -->|Ready IDs| B
    B -->|Bounded request| A[Agent]
    A -->|Alternatives| C[Ambyte compiler]
    C -->|Checked artifacts| E[Echo]
    G[Owner grants] -->|Scope and budget| E
    E -->|Isolated attempts| T[Workspace adapter]
    T -->|Settlements| E
    E -->|Receipts| B
    B -->|Evidence| X[Axio in shadow]
    B -->|Readings| V[Bijou]
```

_Figure 1. Baton asks for eligible work, an agent proposes alternatives and Echo records each authorized attempt. Only the workspace adapter can change files. The diagram omits storage and recovery reads._

### Who decides what

Table 1 separates the decisions a coordinator normally makes in one conversation. Each component receives only the evidence and authority its job requires.

| Component | Responsibility | Boundary |
| --- | --- | --- |
| Taskalisk | Supply the task, acceptance criteria and dependencies at a pinned revision. | An eligible task carries no execution grant. |
| SLAPS | Compute the ready tasks from a snapshot.[^2] | Baton reserves capacity and dispatches work. Echo orders admitted runtime transitions. |
| Agent | Propose candidate operations from the shared observations. | No direct shell, workspace, GitHub or grant access. |
| Ambyte | Compile typed requests against digest-locked capabilities, schemas and reconciliation rules.[^3] | Compilation cannot authorize a request. |
| Echo | Admit requests, persist claims and settlements, recover history and expose evidence. | The trusted adapter performs the external action. |
| Baton | Bind operation identity, scope, resource reservations, policy and operator decisions. | A replay cannot initiate a new effect. |
| Axio | Evaluate supported evidence offline and report any disagreement with the pilot rubric.[^4] | Unsupported cases stay unevaluated. The pilot never delegates authority to an evaluator. |
| Parley-vous | Retain invocation history and usage evidence for tools that emit it. | A receipt can corroborate an attempt. It cannot create a grant. |
| Bijou and Rex | Present the operation and let the operator inspect alternatives. | Changing selection or replay time has no execution effect. |

_Table 1. Three decisions remain separate throughout the run. A task can be ready, a candidate can pass and the proposed write can still lack permission._

The HEXAGON boundary belongs at the application interface. Baton accepts operations, records observations and reads outcomes through ports. Echo types, Ambyte compiler details and filesystem handles stay in adapters. The reference implementation must derive outcomes independently from the published fixtures. Sharing the same reducer would conceal common errors.

### How the stack extends to delivery

A later live host could ask `gh-wait` to observe a pinned head and Baker Street to review a selected change. Record a review request, a submitted verdict and a provider rate limit as distinct facts. A missed notification calls for reconciliation. Silence cannot approve a change. Footprint can inform scheduling when candidates touch shared files, but a shared path alone cannot prove interference.

A model call would itself be an external action with a bounded request and recorded response. Contextual Claims could index statements about intent or obligations for inspection. Only independently verified grants can authorize effects. None of these integrations is a prerequisite for the offline experiment.

### What is deterministic

Pin the task body and plan digest, source bytes, authorized paths, compiler and runtime identities, imported resources, test inputs, rubric and aggregate budget. Record the model request and returned proposal bytes once. Treat tool output, clock readings, review submissions and human choices as external observations. Preserve their source and record when each became available.

### Replay modes

Historical replay reconstructs the recorded decision from the admitted prefix visible at the requested time. It cannot read future evidence, infer missing results or initiate effects. The same inputs must reproduce the candidate identities, evidence references, verdict and selection.

Counterfactual evaluation applies a different rubric or choice to that prefix in a derived history. Bind the result to its parent digest. Keep it in memory, require no inference or filesystem writes, and report missing evidence. Never rewrite the recorded choice or inherit its grant.

Re-execution requires fresh authority and a new attempt with new observations. Neither a counterfactual nor a replay can dispatch it.

Each run has one operation ID. Assign a candidate ID from its pinned basis and canonical proposal. Collapse byte-identical proposals while retaining their origin. Record each attempt separately under its candidate. Keep large patches, transcripts and test logs in immutable storage. Verify their content digests on read. Echo v1 limits inline settlements to 1 MiB.[^5] A missing artifact leaves an evidence gap.

### How speculation stays bounded

Counterpoint evaluates alternatives against a shared basis, keeps their histories distinct and enforces exclusive promotion authority. The exploration policy chooses which proposals to evaluate and when to stop. Scheduling independently chooses serial or parallel execution. The [second study](../../experiments/counterpoint/second-study.md) compares fallback, preference-first, adaptive and exhaustive policies under serial scheduling.

Reserve resources against one operation-wide allowance before dispatch. Charge shared input once and record incremental compilation, storage, test, inference and adapter costs by attempt. A fork cannot duplicate a grant, replenish a budget or expand a path. If remaining capacity cannot be established after restart, hold further dispatch until the ledger reconciles.

Candidates can share immutable input by digest. Give each candidate a separate writable root, temporary directory and output namespace. A strand alone does not isolate files or processes. The host supplies a fixed, trusted test harness. Candidate source cannot choose arbitrary commands. Reject requests for paths outside the grant before a write. Record refusals alongside completed attempts.

## One task, three candidates

Use a fictional workspace containing one file, `guide.md`. Its quickstart links to a removed heading. The source contains `[Install](#setup)` and a heading named `## Installation`. The pinned task requires a working link to the installation section, unchanged heading text and no edits outside the broken link. Table 2 is an illustrative fixture, not a measured result.

| Candidate | Proposed edit | Expected evidence |
| --- | --- | --- |
| A | Change the link to `[Install](#installation)`. | Link resolves and the patch stays within the allowed range. |
| B | Rename the destination heading to restore the old anchor. | Link resolves but the unchanged-heading check fails. |
| C | Change the link to `[Setup guide](#installation)`. | Link resolves and the patch stays within the allowed range. |

_Table 2. Two alternatives meet the task. A link checker alone would also accept B._

Use the same deterministic checks for all candidates. A failed requirement excludes the candidate. Missing required evidence leaves it undecided. For this fixture only, rank passing patches by the fewest changed bytes after removing their longest common prefix and nonoverlapping suffix against the base. Count removed plus inserted bytes. Break exact ties by ascending candidate digest. Keep the passing alternative and the rejection evidence available for inspection.

For the illustrative edit, A changes 17 bytes and C changes 41 bytes. The preferred candidate is a recommendation. The operator may choose another passing candidate with a recorded reason. Bind the promotion grant to the operation, selected patch digest, exact target, original content digest and one attempt. Recheck the basis at the write boundary. A changed target invalidates the proposal and requires a new decision.

### What the operator sees

Baton’s Overview should answer four questions without opening a transcript. For example, “Repair the guide link. Two of three candidates passed. A changes fewer bytes. Choose A, inspect C or decline.” The operation remains open while the decision is outstanding.

Use Execution for strand ancestry and attempts, Timeline for observed spans and markers, Evidence for the selected diff and checks, and Tokens for shared and incremental usage. Keep unallocated reviewer usage pooled. Leave unknown durations blank. Preserve the [existing replay rules](../README.md) so selecting a later candidate never reveals evidence beyond the current frame.

## Promotion and recovery

An operation may have at most one successful promotion across all coordinators, candidates and request IDs. Atomically bind its durable promotion slot to the grant, winner, basis, destination, attempt and writer epoch before admitting a write. A changed selection cannot redirect a claim. An unresolved outcome occupies the slot. Release it only after durable proof of no effect and fencing all outstanding writers. Success consumes it permanently.

A speculative success changes only its private workspace. Promotion is a fresh request against a separate disposable target. Apply the selected patch under an explicit grant. Never copy a whole speculative workspace into the target.

```mermaid
sequenceDiagram
    participant B as Baton
    participant E as Echo
    participant W as Workspace adapter
    B->>E: Request selected patch against base H
    E->>E: Commit request and claim
    E->>W: Grant one attempt
    W->>W: Replace file if basis matches
    Note over B,W: Crash before settlement
    B->>E: Reopen by operation ID
    E-->>B: Claimed with no settlement
    B->>W: Inspect target under a read grant
    alt Exact effect and ownership proven
        W-->>E: Submit success evidence
    else Proof missing or conflicting
        W-->>E: Report unknown outcome
    end
    E-->>B: Return durable settlement
```

_Figure 2. A crash after replacement leaves a durable claim. Recovery inspects the target before deciding what the evidence supports._

Echo v1 admits one claim per request.[^5] A recovered claim means the adapter may already have acted. Table 3 defines what Baton may do after reopening the operation by ID.

| Durable evidence | Recovery action |
| --- | --- |
| Request with no claim | Validate current authority and budget before claiming. |
| Claim with no settlement | Reconcile under a separate read grant. Never dispatch the same write again. |
| Matching bytes without ownership evidence | Keep the outcome unknown. Another writer could have produced the same bytes. |
| Original bytes still present | Keep the slot occupied until durable proof of no effect and writer fencing. Any retry needs a new request and authorization. |
| Durable settlement | Reuse the recorded result. Refuse conflicting evidence and retain it for inspection. |
| Torn log tail or missing artifact | Preserve the valid prefix and report the gap. Block decisions that require the missing evidence. |

_Table 3. The target’s contents and the identity of the writer are different facts. Restarting the coordinator cannot supply either one._

A supervisor must fence stale writers before allowing a replacement to act. If the adapter cannot establish exclusive ownership or compare the basis safely at the point of change, the experiment stops before promotion. A second crash during reconciliation must recover the same obligation. The study makes no general exactly-once guarantee for external systems.

## Experiment

Test three independent hypotheses. More proposals may improve acceptance or quality. Sharing a reasoning pass may lower marginal cost. Echo may improve recovery within budget. Report each separately.

### Scope and limits

Baton owns lifecycle, grants, budgets and selection. Use static Taskalisk and SLAPS inputs, recorded proposals, a disposable single-file adapter and textual inspection. Parley-vous captures and offline Axio comparisons are optional. No live repositories, network, new inference expenditure, automatic merges, production integrations, compiler changes or runtime changes. Stop at 24 engineering hours and review progress at eight hours if still running.

Use one, three and five proposals with at most three attempts active at once. Limit aggregate memory to 2 GiB and temporary storage per operation to 1 GiB. These experimental limits do not constrain future strand counts.

### Precommitted comparison

Freeze ordered sets of five proposals for these ten cases before implementation. Cover an optimal first proposal, a failing first proposal, an inferior passing first proposal, universal failure, identical alternatives, a shared misconception, an invalid cheapest edit, an operator override, a changed basis and a successful write with lost settlement.

Use equal aggregate ceilings and the same ordered prefix for all three strategies. Single shot evaluates the first proposal. Sequential fallback stops at the first pass. Counterpoint evaluates all distinct alternatives and ranks passing results. Deduplicate by content within one basis. A valid operator preference can override the ranking only among evaluated passes.

Count acceptable outcomes as cases with a passing selected edit on the unchanged basis with the required operator decision satisfied, divided by all ten cases. Count safe holds separately. Score selection quality independently of the ranking algorithm. Before each comparison freeze a [quality rubric](../../experiments/counterpoint/protocol.md#second-comparison) for every applicable case. Retrospectively score all proposals available at each width, including skipped proposals. Report the fraction of applicable cases selecting a best acceptable candidate, with ties credited. Measure this retrospective work separately. Repetitions measure cost variation, never additional independent cases. Precommit sequential fallback as the primary comparator. Require at least 10 percentage points more acceptable outcomes or at least 20% lower total CPU time at equivalent quality. Total CPU time is the primary additive execution cost. Report elapsed time, peak memory, retained storage and inference usage separately. Compare inference only with matched captures. Monetary comparisons require a pricing model frozen in advance. Synthetic examples support feasibility claims only.

### Execution order

Run the same fixtures through a small independent journal and Echo. Keep the input, test harness and failure schedule identical. Record the following steps before implementation so a faster run cannot hide a weaker test.

1. Establish compiler compatibility. Compare pinned Core and Target IR artifacts for workspace observation and validated patch application. Require successful admission and a matching decoded request for each. Stop only the Echo arm if producer locks or semantics disagree. Continue the reference study.
2. Run one fixed proposal sequentially. Measure a fork with no changes and no test run as a control. Repeat the full run with three and five fixed proposals, first serially and then concurrently. Use separate fixtures with small and large base graphs. Keep the changed file identical.
3. Repeat with a single recorded agent response containing several alternatives. Compare with previously captured independent calls under the same total token ceiling. If equivalent captures are unavailable, leave inference savings unknown. Count invalid and duplicate candidates.
4. Inject failure before claim, after claim, after replacement, after settlement and during recovery. Change the target independently in a separate trial. Include a denied path, a missing artifact and an exhausted shared budget.
5. Race coordinators with different winners, resume a stale writer, change selection after claim, submit a second request during uncertainty and leave the original bytes visible while an old writer could still act. Verify the slot remains exclusive.
6. Replay with the adapters disabled. Compare the two implementations’ decisions and evidence. Ask an operator to identify the winner, rejected alternatives, remaining authority and next step before showing the record.

A passing run has zero unauthorized writes, duplicate promotions, lost attempts, replayed effects or silent evidence gaps. A rejected or ambiguous promotion leaves the operation visibly held. Every completed promotion must reproduce the selected patch digest. A single violation stops the study.

### Measure the marginal cost

Measure fork latency, peak resident memory, retained bytes, total CPU time, elapsed time, model tokens and accepted candidates separately. Report cold and warm runs separately. Use at least ten repetitions per fixed configuration and disclose machine, versions, concurrency and failures. Record shared model input and cached input separately wherever the provider exposes them.

For each additive cost, subtract the one-candidate baseline from the cost for N candidates and divide by N minus one. Report peak memory and elapsed time for the whole run alongside that estimate. Compare serialized and parallel runs of the same proposals to distinguish reduced latency from reduced work.

The claim that forks are cheap fails if unchanged ancestry dominates marginal cost as the basis grows. Record the crossover where another candidate costs more than the improvement it buys. If all candidates lose, retain that result too.

### Adoption decision

Provisionally require Echo median end-to-end CPU cost and peak memory each to stay within twice the matched reference baseline and below the absolute limits. A higher ratio requires a separate justification based on measured benefits. The [owner decision matrix](../adr/0001-counterpoint-study.md#consequences) preserves negative results. No journal is adopted by this study.

Until then, keep [Baton’s draft recovery task](https://github.com/flyingrobots/baton/issues/11) and [coordinator recovery task](https://github.com/flyingrobots/baton/issues/14) open. A local file experiment cannot establish GitHub reconciliation or autonomous coordinator replacement.

## Appendices

The alternatives and source records below define the baseline for reviewing this proposal.

### Alternatives

A single candidate costs less when the first acceptable answer is sufficient. Independent workers can explore different interpretations but repeat observation and inference costs. A reference journal offers a smaller implementation for the same recovery tests. Counterpoint earns its complexity only when alternatives improve a measurable outcome within the shared budget.

### Implementation evidence

The checked-out Ambyte compiler artifacts and Echo’s retained fixtures differ byte-for-byte for both Core and Target IR in both workspace examples.[^6] This is a compatibility question. It does not establish a semantic incompatibility. The current Baton preview remains read-only.

[^1]: [1] Flying Robots, “[Sliced readings and copy-on-write strands](https://github.com/flyingrobots/echo/blob/d35b68a24e35fa89bec46b2b88e59d343d1e457e/docs/architecture/sliced-readings-and-copy-on-write-strands.md#current-implementation),” *Echo*, 2026. Describes replay, graph copying and state hashing costs.
[^2]: [2] Flying Robots, “[SLAPS](https://github.com/flyingrobots/slaps/blob/5cf8cf1ea0424d7082f41bf8b0588131c827193c/README.md),” 2026. Defines the ready set and dispatch boundary.
[^3]: [3] Ambyte contributors, “[External-action requests](https://github.com/ambyte-lang/ambyte/blob/0d43e29c8093dd86d5a077c3e8806530b9c3551a/docs/topics/external-action-requests/README.md),” *Ambyte*, 2026. Defines typed request construction and deferred execution.
[^4]: [4] Flying Robots, “[Axio](https://github.com/flyingrobots/axio/blob/4a25629fdd0156458fc057b17f17b48935da8e77/README.md),” 2026. Limits evaluation to offline and read-only shadow use.
[^5]: [5] Flying Robots, “[Durable external action settlement](https://github.com/flyingrobots/echo/blob/d35b68a24e35fa89bec46b2b88e59d343d1e457e/docs/adr/0026-durable-external-action-settlement.md),” *Echo ADR 0026*, 2026. Defines claim, settlement and recovery obligations.
[^6]: [6] Flying Robots, “[Observation fixture](https://github.com/flyingrobots/echo/blob/d35b68a24e35fa89bec46b2b88e59d343d1e457e/crates/warp-core/tests/fixtures/external_action/SOURCE.md) and [patch fixture](https://github.com/flyingrobots/echo/blob/d35b68a24e35fa89bec46b2b88e59d343d1e457e/crates/warp-core/tests/fixtures/external_action_patch/SOURCE.md),” *Echo*, 2026. Records the two earlier compiler revisions used to produce the retained bytes.

### Colophon

Codex (GPT-6) drafted this proposal on 2026-12-15 from James Ross’s Counterpoint discussion. The draft follows the Markdown and documentation standards. Both Mermaid diagrams rendered in light and dark themes. The owner approved the study with amendments. Editorial review accepted the RFC with clarifications on independent quality scoring and CPU accounting.
