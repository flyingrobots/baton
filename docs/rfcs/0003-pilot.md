---
title: "RFC 0003 pilot — Verify one review claim through Echo"
summary: Record compatibility acceptance and the bounded generation pilot.
type: decision
visibility: public
status: proposed
created: 2026-12-15T13:00:00Z
---

# RFC 0003 pilot — Verify one review claim through Echo

**Gate 0 accepted. Gate 1 blocked at [lawpack authoring](../../experiments/counterpoint/generation/README.md).** The [compatibility ledger](../../experiments/counterpoint/reconciliation.md) binds the two accepted workspace vectors. Freeze the generator inputs and independent behavioral oracle before generation. Detect semantic drift even with identical wire shape. Carry execution-only checks forward without running them. Return at completion or the eight-hour cumulative checkpoint. Gates 2–5 remain unauthorized.

## Scope and prerequisites

Test one revision R, attempt 7, a Boolean review result and two observers. Exclude a Baton port, successor execution, live dispatch, promotion, general claim parsing and adoption decisions.

Gate 0 needs local immutable compiler and runtime snapshots, the [artifact identities](../../experiments/counterpoint/compatibility.json), the original observation and patch inputs, offline dependencies, an existing admission path and independently readable decoded requests. Record tool versions and hashes. Missing inputs block the gate. No fetching or editing pins.

Before Gate 1, require an approved compatible pair, a supported Wesley extension point, a lawpack authoring path and a supported way to associate reviewed operations with declarations. Freeze the SDL profile, policy, source keys, fixtures, expected answers and independent oracle before implementing the producer. Use disposable fixture keys only. If a necessary compiler or runtime feature is absent, return a gap report.

## Resource estimate

These are proposed engineering caps for one narrow demonstration. They assume existing tools can perform the work without compiler or runtime changes.

| Gate | Hours | Evidence required to advance | First owner to investigate |
| --- | ---: | --- | --- |
| 0. Compatibility | 2 | Four matching artifact pairs, successful admission and equal decoded requests | Ambyte and Echo |
| 1. Generation | 6 | Reproducible bundle, typed clients and independent golden checks | Wesley and claims author |
| 2. Native execution | 6 | Admitted operations, exact graph topology and atomic rejection | Ambyte and Echo |
| 3. Observation | 4 | Frozen answer matrix and hidden-history twins | Contextual Claims |
| 4. Verification | 4 | Standalone Rust verifier agrees with the independent oracle | Claims verifier |
| 5. Recovery | 2 | Fresh-process recovery records and retry counts | Echo |

*Table 1. The full conditional estimate is 24 hours including evidence capture. Unused Gate 0 time does not transfer.*

Keep this budget separate from Study 3. Checkpoint at eight cumulative hours if further work is approved. Stop at each cap without transferring hours. Use at most three concurrent attempts, 2 GiB aggregate memory and 1 GiB temporary storage per operation. No network, new inference, live repositories, compiler or runtime edits, publication or external effects. Preserve [Study 3 controls](0002-evidence-sufficiency.md).

## Gate 0 decision procedure

The [previous diagnosis](../../experiments/counterpoint/second-study.md) found that Echo imported observation artifacts from Ambyte revision `97ef5eaf` and patch artifacts from `cf8c17f9`. Both differ from `0d43e29c`. These are the historical pins from the second diagnosis: the Ambyte entries in the [pin record](../../experiments/counterpoint/compatibility.json) match the candidate accepted at `0d43e29c`, while the Echo entries remain historical. The [Gate 0 record](../../experiments/counterpoint/gate-0.md) owns the accepted workspace baseline recorded in the [compatibility ledger](../../experiments/counterpoint/reconciliation.md). No new compatibility run accompanies this proposal.

1. Check input and procedure freshness first. Reuse unchanged comparisons and diagnose the smallest legitimate resolution. Require one approved compiler and runtime combination. Historical reproduction establishes provenance alone. Compare observation Core, observation Target IR, patch Core and patch Target IR byte for byte with their corresponding runtime pins. Record all four digest pairs and declared identities. Check the source Core references and resource identities.
2. On any discrepancy, stop before admission. Ambyte owns emitted artifacts. Echo owns imported pins and admission expectations. Return the field differences and request a separately reviewed resolution.
3. Only after all four match, submit the frozen operations to the offline admission path. Require an accepted verification record and compare independently decoded request identities, types and values on both sides. Denial, disagreement or unavailable decoding blocks advancement.

Passing establishes compatibility for those inputs alone. The claims program must earn its own admission at Gate 2.

## Acceptance fixtures for later gates

Each gate consumes the preceding evidence. The [RFC](0003-claims-lawpack.md) defines the graph in Figure 2 and the expected judgments in Table 2.

1. **Generation.** Build twice from identical pins. Compare canonical digests per artifact and round-trip Rust and TypeScript values. Reject a stale client, reversed edge, missing field, unknown variant and unsupported effect. Require an independent expectation for each case.
2. **Native execution.** Submit recorded Ambyte source through Echo. Traverse K, P, N, S and F and their five edges. Ten distinct submissions asserting P must yield ten occurrences, one shared P in this fixture and a single source when all cite S. Retry one submission without adding facts. Deny unauthorized writes and reject malformed input, stale basis and mismatched attempts atomically.
3. **Observation.** Replay K, then S, then private F. Compare Alice's full encoded witness with a twin omitting F. Bob must establish both reports and their conflict while the outcome is inconsistent. Rewind before F. Require an uncontested pass in the designated domain. Reject narrower evidence for that decision and reject a fabricated grant independently.
4. **Verification.** Supply only witness bytes and independent trust inputs to a fresh Rust process. Check every frozen answer, remove each necessary dependency, corrupt a signature and substitute another domain. Authentic contradiction must remain distinguishable from invalid evidence. Score unnecessary refusals as well as unsupported answers.
5. **Recovery.** Establish which durable boundaries the admitted rewrite exposes. Kill a child on either side of each commit and recover in a fresh process. Expect pending only when acceptance can commit separately from application. Record an atomic transition as such. Retry the same identity and require exactly one final application. Exclude power-loss claims.

Require zero unsupported conclusions, unnecessary refusals on answerable fixtures, hidden response differences, unauthorized effects and duplicate applications. Record timing differences separately. Measure discovery, construction and verification CPU independently with witness and history sizes.

## Failure record and handoff

At the first failure, missing prerequisite or resource breach, stop dependent work. Preserve the fixture, pins, expected and actual observations, gate owner, resource use and smallest reproducible discrepancy. Mark later gates untested. A direct store write, alternate backend or generated oracle cannot stand in for a failed component.

Return the gate ledger for an owner decision. Even a full pass leaves programmable Baton and successor admission tests to a separate RFC.
