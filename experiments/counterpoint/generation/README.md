---
title: Gate 1 — Claims generation ledger
summary: Wesley preserved the review contract. Ambyte rejected runtime effects without a target adapter.
type: reference
visibility: public
created: 2026-12-15T17:21:55Z
---

# Gate 1 — Claims generation ledger

**Blocked at Ambyte lawpack authoring.** The application profile classified two high-level operations as runtime effects while excluding target adapters. Ambyte requires a pinned implementation for runtime effects. No usable bundle or client was produced. [Gate 0](../reconciliation.md) remains accepted for its two workspace vectors.

## Prerequisites and observations

The approved [pilot](../../../docs/rfcs/0003-pilot.md) permits an application-owned generator through existing interfaces. Wesley documents external generators and exposes `wesley_core::lower_schema_sdl`. Ambyte exposes `ambyte_syntax::author_lawpack`. Echo's mutation example shows how reviewed source names a digest-pinned lawpack and calls its exported operations. These interfaces exist. The preflight missed a constraint on combining them.

| Input | Revision |
| --- | --- |
| Local Wesley checkout | `4a9b8a91c79142d504bec45305dccf5e326c4072` |
| Ambyte | `0d43e29c8093dd86d5a077c3e8806530b9c3551a` |
| Echo reference only | `5739b8e785060ab22d64d15849319b36af08bbfa` |
| Baton [frozen inputs](freeze.md) | `5821c7b6abb9017b7f22b3ea26b5f21c3cb3a357` |

*Table 1. The locally checked-out Wesley revision was used throughout. No remote was fetched.*

The [probe](main.rs) lowered the [SDL](claims.graphql) to Wesley IR 1.0.0 and projected three node types, four directed relations, two mutations and a query. The [handwritten oracle](oracle.mjs) and [vectors](vectors.json) were committed before the first lowering. The tests below concern the input to authoring.

| Check | Result |
| --- | --- |
| Frozen projection | Agrees with the independent contract |
| Replace assert capability with attach | Same node fields. Oracle rejects changed requirement |
| Swap supports and contradicts | Same wire shape. Oracle rejects changed relations |
| Remove list ordering | Same list representation. Oracle rejects lost order |
| Change create to delete | Local profile rejects unsupported effect |
| Author runtime exports without a target adapter | Ambyte refuses the bundle |
| Repeated generation, typed client round trips, stale bindings and client rejection cases | Untested after refusal |
| Actual Boolean polarity, provenance, edge creation and ordered traversal | Deferred to separately authorized execution |

*Table 2. Agreement on the projection proves neither lawpack generation nor runtime behavior.*

## Minimal discrepancy

The effect coordinates `claims@1.assertReview` and `claims@1.attachReceipt` have execution class `runtime`. The target adapter list is empty. Ambyte's `crates/ambyte-syntax/src/lawpack.rs` lines 350–360 reject even one such effect. The outer diagnostic was `InvalidLawpack`. The exact cause follows.

```text
RuntimeEffectWithoutTargetAdapter
manifest.targetAdapters
at least one digest-locked target adapter for runtime effects
```

The attempted definition used the capability name as a footprint label. That cannot establish authority or describe the actual graph footprint. No verifier proved those obligations. The diagnostic establishes a gap in this application mapping. It establishes no missing compiler feature or runtime defect.

## Proposed correction for owner review

Revise the application profile and freeze a new fixture before retrying. Keep the two user-facing operations as reviewed Ambyte intents. Associate each with its own required capability, basis, footprint, failure conditions and budget. Generate lawpack declarations for the primitive effects those intents actually compose. Bind them through a reviewed, digest-pinned target adapter. Keep the independently written semantic oracle and the missing-adapter negative control.

Use Echo's `crates/warp-core/tests/fixtures/edict-effect-mutations/source/WriteGraph.edict` and adjacent `edict.lawpack.json` as a pattern. They bind primitive node and edge writes to `echo.dpo@2`. Gate 0 tested workspace requests under `echo.dpo@1`. Require separate compatibility evidence for the new target. Before retrying, establish whether the supported primitives can represent the required effects and receipt checks. Report any missing binding rather than inventing an intrinsic, treating a runtime effect as proof-only or borrowing another application's adapter.

The application owns this correction. A subsequent generation decision can permit authoring and checking the adapter declarations while keeping actual graph execution closed. No change to Wesley, Ambyte or Echo is proposed on current evidence.

## Reproduction

Table 1 records the historical frozen input identities used during Gate 1 (Ambyte `0d43e29c` predates the `amblicit-syntax` -> `ambyte-syntax` rename, and Baton `5821c7b6` predates `generation/main.rs`). To reproduce this probe on the current renamed crates, use sibling checkouts of this Baton branch, Wesley at `4a9b8a91`, Ambyte at `d31a68263079f5492c8a511dce78db3b86e01c02` (`d31a6826`, post-rename providing `crates/ambyte-syntax`), and the Echo fixture checkout required by [prerequisites/README.md](prerequisites/README.md) (`echo-claims-0003`, read by `tests/declarations.rs`). From this directory with Cargo 1.100.1, Node 26.13.1, and a populated local Cargo cache (or after running `cargo fetch --locked` once online before enabling offline mode), the first command reproduces the expected failed build. The other commands check the diagnostic and controls.

```sh
export CARGO_NET_OFFLINE=true CARGO_BUILD_JOBS=1 CARGO_PROFILE_DEV_DEBUG=0 CARGO_INCREMENTAL=0
cargo run --offline --locked -- claims.graphql target/probe
cargo test --offline --locked
cargo clippy --offline --locked --all-targets -- -D warnings
cargo fmt --all -- --check
```

The generation command exited 1 before creating the bundle directory. Both diagnostic tests passed, as did focused Clippy and formatting. The run stopped within the six-hour cap and before the cumulative checkpoint. Builds used one job and about 209 MiB of local target storage. No network, paid inference, publication, merge or external project edits occurred. Gates 2–5 remain closed.
