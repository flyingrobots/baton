---
title: Gate 1 frozen claims profile
summary: Define a closed generation experiment for one review and two source references.
type: reference
visibility: public
created: 2026-12-15T17:18:53Z
---

# Gate 1 frozen claims profile

Historical Gate 1 frozen inputs used the public Wesley lowerer at `4a9b8a91` with default features off and Ambyte authoring at `0d43e29c` (which predates the `amblicit-syntax` -> `ambyte-syntax` crate rename; current reproduction uses Ambyte at `d31a68263079f5492c8a511dce78db3b86e01c02` (`d31a6826`) providing `crates/ambyte-syntax` as noted in [README.md](README.md#reproduction)). The [Gate 0 record](../reconciliation.md) covers only the workspace vectors. Echo's separate example at `crates/warp-core/tests/fixtures/edict-effect-mutations/source/WriteGraph.edict` demonstrates source imports by manifest digest and qualified effect. It establishes the association mechanism only. No claims execution or package admission is authorized.

The [SDL](claims.graphql) defines this closed profile. Every field and list item is required. ID, Revision and SourceRef are distinct nonempty ASCII identifiers of up to 64 letters, digits, underscores or hyphens. Each ordered adjacency has at most 16 entries. Object references project as IDs. Preserve edge direction and order through separate typed edges with ordinals on lists. Lawpack declarations bind operations to capabilities through explicit footprint obligations. No target adapter, executable body or real authority is included.

The owner-approved [review example](../../../docs/rfcs/0003-claims-lawpack.md) supplies the rule. The [vectors](vectors.json) describe R, attempt 7. K and K2 separately assert P. S reports pass and F reports failure. The ordered links share one source. S and F are opaque fixture references. No signing material or authenticated receipt is needed or generated here. Pin authentication inputs separately before execution.

The [independent oracle](oracle.mjs) compares the complete projected contract and both decoded round trips. Generate twice into separate directories and compare every file. Both clients must reject stale bindings, missing fields, unknown kinds and invalid bounds. Reject a reversed edge, an unsupported effect and an otherwise identical schema with an exchanged capability, swapped relation names or lost order. The oracle must distinguish semantic drift from malformed structure. Test actual polarity, provenance, ordering and edge effects against these expectations at Gate 2 only. No second scheduler is involved.
