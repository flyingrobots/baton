---
title: "Modern Echo prerequisite verification"
summary: "The compiler-built link reproduces and recovers. Claims still needs an input-bound footprint and independent confinement evidence."
type: reference
visibility: public
created: 2026-12-15T17:47:00Z
---

# Modern Echo prerequisite verification

**The link passes. Gate 1 remains blocked.** The candidate has a working authored-effect path. This investigation leaves the [historical compatibility decision](../../reconciliation.md), [original failure](../README.md), [proposed limits](profile.json) and [independent fixtures](expectations.json) intact. No Claims generation or execution took place. The four phases each stayed within two hours.

## 1. Clean publication

The [verification record](modern-echo.json) gives immutable identities, the upstream publication receipt, decoded artifact hashes, unchanged lockfile hashes, arguments, process measurements and individual test results. Use a clean scratch root named `$D` with sibling directories `ambyte` and `echo`. Use Cargo 1.96.0 on aarch64-apple-darwin, one build job, no incremental compilation and zero dev and test debug information. The only network operation needed for these builds was locked Cargo acquisition for the host target. Builds and tests ran offline. Move the built compiler to `$D/amblicit` before clearing its disposable target. Reclaim build targets between large runs.

| Input | Identity |
| --- | --- |
| Ambyte | `d5f0243864837a69e7ceadd79ad6a1de9e418aec` |
| Echo | `139823a1baf0e9f4604cc4c4dcc1466fc1a98bef` |
| Echo provider under `schemas/edict-provider/package/v1` | `sha256:42ae7448f9c0f30ab84cbf3e1c2a18858ea4ee306d5ba17b2efe586affe7f514` |
| Target profile for `echo.dpo@2` | `sha256:4e60b1297d4d5e38bb9029d225a7074c9e0a7932792cb8644276cdf7ceeb173c` |
| Operation package identity | `7135fb62ae564c06135d5fb39eef917b2737ad1a18a6401a4a3f487e31eb7a5e` |

*Table 1. Investigation candidates only. The operation identity uses Echo's domain-framed BLAKE3 calculation.*

The [upstream harness](https://github.com/flyingrobots/echo/blob/139823a1/xtask/examples/effect_step_publication.rs#L572-L663) built the lawpack and built the application twice. The package and report repeated exactly. A separate byte comparison matched the source import and all five retained artifacts, including adapter and configuration. Both the old target and substituted current profile returned ProviderLowererRefused, exit 2. The downstream test recomputed the identity on the matching retained bytes. This establishes reproduction of this executable across the provider change. It supplies no general equivalence proof.

## 2. Execution and recovery

The [downstream consumer](https://github.com/flyingrobots/echo/blob/139823a1/tests/public-effect-host-consumer/link_package.rs#L498-L714) passed all eight tests with only `trusted_runtime`. The installed owner policy binds package, operation, authority, resource ceilings and effect host constraints. The invocation supplies an independently checked grant, basis and semantic budget. The Tick committed a single edge and recorded Applied. A fresh host recovered the outcome, state root and commit from the filesystem WAL. An idle Tick left one edge and one retained Tick. Wrong package, foreign evaluation, missing profile and undeclared dependency controls passed.

The 79 focused library tests cover 11 admission, 11 key and 57 Tick cases. They include staged failure without publication, forged admission, out-of-footprint writes, budget refusals and [torn-tail recovery](https://github.com/flyingrobots/echo/blob/139823a1/crates/warp-core/src/trusted_runtime_host/effect_tick_tests/wal_recovery.rs#L695-L720). A further 11 pipeline tests used both runtime and bootstrap features for grant and read evidence. Only the downstream suite establishes consumer feature independence.

An accepted internal Action can resume under Echo's validated WAL protocol. A committed outcome survives reopening. The fresh host test runs in one process. It establishes neither power-loss durability nor permission to repeat an ambiguous external action. External promotion stays held pending positive reconciliation and fencing.

## 3. Vocabulary

Inspection covered 44 tracked Echo lawpack JSON paths and six in the Ambyte source export. No application-independent definition with the complete required vocabulary surfaced. [Jedit's definition](https://github.com/flyingrobots/echo/blob/139823a1/crates/warp-core/tests/fixtures/replace-range-bound-crosscheck/source/edict.lawpack.json) combines atom and range reads, node and edge ensures and replacements under its own authority. The mutation example separately supplies create-node. Keep one import. Prefer a Claims-specific declaration using existing primitives if no reviewed shared definition satisfies the profile. Reuse neither Jedit's grants nor its application semantics.

For assertReview, reserve the submission, occurrence, proposition and anchor slots before checking for duplicates or creating records. For attachReceipt, reserve the occurrence, anchor, atom, trusted source, report, observation and both polarity ranges. Check issuer status, revision and attempt before deriving polarity. A caller-supplied assertion cannot authenticate its source. No existing fixture demonstrates these composite invariants.

## 4. Confinement and budgets

All four [Ambyte emission tests](https://github.com/ambyte-lang/ambyte/blob/d5f02438/crates/amblicit-syntax/tests/effect_bound_emission.rs#L127-L202) passed. The link produced its expected declaration and constant bound of 2,674 units under `ambyte-tariff/3`. Missing templates omit both fields, partial coverage fails and a key sourced only from a prior graph read fails. An exact key needs an invocation path or constant. Echo checks actual footprint coverage. A conservative reservation may cover a class, but [prefixes alone grant no typed node or range access](https://github.com/flyingrobots/echo/blob/139823a1/crates/warp-core/src/edict_effects/keys.rs#L440-L475).

| Obligation | Evidence and remaining work |
| --- | --- |
| Absence | Named missing nodes, absent atoms, empty source buckets and missing sources are distinguishable. Reserve the exact slot even on a miss. A failed or incomplete scan cannot establish absence. |
| Ordered relations | A source and edge type identify membership. Semantic order needs an explicit protected ordinal or ordering record with its own dependency. Reject duplicate positions, incomplete scans and overflow. |
| Complete ranges | The link returns at most four edges and scans eight. Claims permits sixteen per relation. Account for the entire source bucket, including the opposite polarity and reports. Two full lists plus one report already require 33 inspected edges if colocated. |
| Authorization | Exact-package and mismatched-grant controls passed. Independent owner policy must restrict every writer and bind the authenticated operation. The fifteen frozen Claims denials remain unexecuted. |
| Cost | The link's semantic bound cannot price Claims. Compute each intent's bound independently and compare physical limits separately. A list of sixteen pairs of 32-byte identifiers alone uses 1,024 bytes before framing. Returning it would exceed the proposed result ceiling. The public operation can return a bounded reference if the contract permits it. |

*Table 2. Generic evidence and application-specific obligations.*

The frozen public signature supplies claim and source identifiers. It does not expose every internal key. Before generation, specify how a trusted, basis-bound invocation supplies and corroborates referenced IDs, both ranges and order metadata. Never grant the caller control over polarity, ordering or issuer validity. Stop if these dependencies cannot be covered under existing interfaces. There is no demonstrated need for a new intrinsic or another capability system.

## Decision requested

Keep the candidate isolated. Estimate **nine additional engineering hours** conditional on owner review. Allow two for an input and footprint mapping with independent budget checks, two for one application declaration and deterministic generation, three for typed client conformance and two for stale bindings and semantic drift. Stop after the first two hours if the profile cannot fit. This estimate removes the previously open provider selection and reproduction work. It excludes execution, new runtime features and any profile relaxation. Gates 2–5 remain closed.
