---
title: "Claims compatibility addendum for echo.dpo@2"
summary: "Three declarations reproduce exactly. The provider and protected operation mapping remain unresolved."
type: reference
visibility: public
created: 2026-12-15T17:30:00Z
---

# Claims compatibility addendum for echo.dpo@2

**Gate 1 remains blocked.** Ambyte can reproduce three Echo examples independently. No inspected example supplies the complete claims contract. Gate 0 remains accepted for the two workspace vectors on `echo.dpo@1`. The [original failure](../README.md), missing-adapter control and independent oracle remain unchanged.

The [modern Echo verification](modern-echo.md) follows this historical comparison and tests a separate candidate generation.

The [Claims mapping checkpoint](mapping.md) compares Jim’s checked edit schedule with two compiler probes and records the remaining proof obligations.

## Target evidence

The comparison used Ambyte `0d43e29c8093dd86d5a077c3e8806530b9c3551a` and Echo `5739b8e785060ab22d64d15849319b36af08bbfa` on production base `d35b68a24e35fa89bec46b2b88e59d343d1e457e`. Compare Ambyte's `fixtures/providers/echo-package/v1` with Echo's `schemas/edict-provider/package/v1`.

| Package | Declared provider digest |
| --- | --- |
| Ambyte copy | `422514fd53eac6cbf0677c61e6239a3f447b04e9a8a17ef3032e12cfa30d1b98` |
| Echo | `96b0c415d679f4db03aa343dce2d0c5e79271cef115f60c64981fd274221c1b1` |

*Table 1. Two packages identify themselves as echo.edict-provider@1.*

Of 28 corresponding files, 22 match byte for byte. Both component binaries, the review and provenance records, the provider artifacts schema and the manifest differ. The target profile, span IR and intrinsic catalog match, including the domain-separated digests in [the frozen profile](profile.json). Shared resources establish no equivalence between the binaries. Select and review one complete provider identity before retrying. Leave both copies intact.

Run `cargo test --locked --offline --test declarations` from the generation directory with the pinned sibling checkouts named `ambyte` and `echo-claims-0003`. All three [declaration probes](../tests/declarations.rs) passed. They compare the source import and retained manifest, adapter and configuration bytes in memory. They exercise neither provider execution nor graph admission.

| Echo fixture | Candidate reuse | Remaining constraint |
| --- | --- | --- |
| edict-effect-step | Read a node atom | Bind the required typed facts and provenance |
| edict-effect-graph-read | Read outgoing edges and ensure an edge | Four results with edge and destination IDs cannot establish a complete ordered range of sixteen |
| edict-effect-mutations | Ensure or create nodes, replace atoms, ensure or replace edges | One example schema per kind, 64-byte atoms, 32-byte identifiers, no ordinal in EdgeWrite and a 64-byte result limit |

*Table 2. Retained examples under crates/warp-core/tests/fixtures. These limits describe the examples.*

Echo's `docs/topics/GeneratedRules.md` explicitly scopes effect bodies to one lawpack. In `crates/echo-edict-provider-lowerer/src/executable_operation/effect_lowering.rs`, lines 177–191 check both the Target IR closure and Core imports. This is a documented restriction of the pinned path. Its long-term intent is unknown. Ambyte's effect-link example also references a different profile beginning with `4e60b129`. A matching target name alone cannot justify reuse.

First seek an existing reviewed export set covering the required reads and writes under one import. If none exists, request review of a shared primitive profile using existing intrinsics. Keep claims semantics in the application. Verify bounded complete reads and a native typed ordinal associated with each ordered relationship. Do not infer order from traversal or serialize the tree. Stop if this requires new provider capabilities. No combined adapter was authored or tested.

## Proposed protected operations

The profile freezes proposed ceilings per operation for steps, bytes, allocation and access counts. They are unmeasured admission limits. Require a verified bound within every ceiling before use. Bind both calls to actor, worldline, frontier, schema, policy, operation digest, submission identity and input digest. Include absent keys and complete relation ranges in conflict checks.

- **assertReview** requires `claims.assert`. Read the authorized revision and attempt, submission slot, proposition key and anchor slot. Ensure the proposition, create the distinct occurrence and anchor it. An identical retry returns the existing result. A conflicting reuse fails. Repetition creates no authenticated source.
- **attachReceipt** requires `claims.attach` and the authorized domain, trust root, issuer policy and receipt digest. Read the occurrence, anchor, proposition, independently authenticated source, issuer status, observation and report slots and ordered ranges. Verify revision and attempt. Ensure the observation and reported proposition, link them with reports and append supports or contradicts according to the authenticated result. Preserve prior reports. Reject caller-selected polarity or order.

Agents receive proposal access and zero protected primitive grants. The trusted host must pin reviewed intent packages and bind delegated authority to the exact request. Echo's `EchoOperationAdmissionPolicy::exact` pins package, operation, authority profile and budget. Independent enforcement must also cover actor rights, input scope, current basis and every alternate write path. Only trusted ingress can authenticate an immutable source. A graph assertion cannot do so.

Require one atomic action per call. Revalidate the basis at commit. Refusals, stale reads, overflow and late failures leave zero domain writes. Hold when evidence is unavailable. Echo's structured buffer discard test suggests a mechanism, but neither atomic claims application nor isolation from other writers has been established. The [independent fixtures](expectations.json) freeze positive cases and bypass, fabrication, authority, relationship and rollback controls for a later gate. None ran here.

## Retry decision

Request the provider owners' determination on the intended composition boundary and approved package. Require reviewed evidence for the joint primitive vocabulary, ordered access, footprint keys, authority confinement and cost bounds. If those prerequisites hold, estimate **11 engineering hours** for a separately authorized retry. Allow two for pin and contract checks, four for mapping and reproducible generation, three for Rust and TypeScript conformance and two for stale-binding and semantic controls. This excludes any new adapter or provider work. No retry or execution is authorized.
