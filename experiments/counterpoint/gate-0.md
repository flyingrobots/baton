---
title: "RFC 0003 pilot — Gate 0 compatibility ledger"
summary: Reuse four unchanged mismatches and propose a coordinated Echo fixture review with independent resource expectations.
type: reference
visibility: public
created: 2026-12-15T13:03:34Z
---

# RFC 0003 pilot — Gate 0 compatibility ledger

**Blocked at artifact identity.** The owner authorized the [diagnostic gate](../../docs/rfcs/0003-pilot.md) only, capped at two engineering hours. No approved coherent pair was established. Gates 1–5 remain unauthorized and untested. Unused time expires.

## Freshness and verdict

On 2026-12-15, Git 2.56.1 reported clean Ambyte and Echo worktrees at the exact commits in the [pin record](compatibility.json). Node v26.13.1 recomputed SHA-256 on the eight local artifact files and read the eight adjacent declared identities. All 16 values matched their respective prior records. The protocol, pin record, field differences and report were unchanged from Baton commit `3ea5f0e`.

The common test remains exact bytes and declared identity at the pinned revisions. Reuse [Study 2](second-study.md) and its [decoded differences](artifact-differences.txt) for that test. The diagnostic adds dependency tracing. It does not rerun historical compilers or claim reproducible builds.

| Check | Evidence | Result |
| --- | --- | --- |
| Freshness | Ambyte `0d43e29c`, Echo `d35b68a2` | Unchanged |
| Observation Core | Echo retained `97ef5eaf` | Bytes and identity differ |
| Observation Target IR | Echo retained `97ef5eaf` | Bytes and identity differ |
| Patch Core | Echo retained `cf8c17f9` | Bytes and identity differ |
| Patch Target IR | Echo retained `cf8c17f9` | Bytes and identity differ |
| Admission and decoded request equality | Prerequisite failed | Skipped |
| Native claims capability and recovery | Outside Gate 0 | Untested |

*Table 1. Historical object matches establish provenance only. The four comparison results come from retained evidence.*

The two historical compiler revisions cannot jointly establish one approved compiler generation. The evidence does not show that Echo would reject a coherent new package.

## Discrepancy classification

The retained fixtures lag the candidate compiler generation. Two independent changes matter.

1. **Resource identity changed.** Each request replaces repeated-byte values for the input schema, settlement schema and reconciliation law. All six replacement identities match the corresponding Ambyte resource sidecars in `fixtures/lawpack/workspace-snapshot` and `fixtures/lawpack/workspace-patch`. Each appears in the retained Core and Target IR differences. Both Target IR source Core references change too. This check establishes declared identity correspondence only.
2. **Representation changed.** Each Core replaces three named byte fields with bounded structural types and removes five type entries. Observation uses basis, payload and scope. Patch uses authority, basis and patch. Matching byte limits alone cannot establish identical validation or behavior.

Semantic change and missing runtime capability remain open questions. No compiler or runtime defect follows from these comparisons.

## Smallest proposed resolution

Request a separately approved Echo fixture update against one reviewed Ambyte generation. Use `0d43e29c` as a candidate pending review. Preserve the old pins for historical replay. Do not relax identity checks.

Echo checks all three resource identities against adapter profiles in `crates/warp-core/src/external_action_adapter.rs` at lines 774–781 and `validated_workspace_patch.rs` at lines 672–679 of the pinned checkout. Mixing new requests with old profiles would give a profile mismatch. The corresponding test helpers in `tests/bounded_workspace_observation_tests.rs` at lines 238–240 and `tests/bounded_workspace_patch_tests.rs` at lines 190–192 derive expected resource fields from the request itself. Passing those helpers alone cannot establish that the intended resources were selected.

The minimum review would proceed in this order.

1. Ambyte maintainers verify both fixture families from one compiler revision. Independently check the six canonical resources, type bounds and both Core-to-Target links. Freeze expected request fields and resource identities from the reviewed contracts before testing Echo.
2. Echo maintainers review a single change covering both directories under `crates/warp-core/tests/fixtures`, namely `external_action` and `external_action_patch`. Import four compiler outputs, four matching identity sidecars and update both source records together. Check every affected profile against independent expectations. Escalate any required runtime or contract change separately.
3. Require exact pair matches and successful offline admission for both requests. Compare decoded coordinates, payloads, resource identities, authority, basis and budgets against independent expectations. Test boundary lengths, over-limit input, mixed generations, substituted resources and stale Core references. Require rejection at the appropriate validation boundary without external effects.
4. Record the approved compiler and runtime pair with hashes. Return for owner review. A pass would establish this prerequisite only. Claims admission remains a later demonstration.

If meaning changed, stop for a versioned migration. If Echo lacks support, document the missing capability and request a separate implementation decision. No refresh, profile change or admission run occurred here.

## Recovery boundary for a future Gate 5

Echo's `causal_wal.rs` distinguishes accepted pending from decided applied. The trusted host tests in `crates/warp-core/tests/trusted_runtime_host_loop_tests.rs` inspect pending acceptance after WAL acknowledgement and recover an applied submission following staging and a tick. Those are source observations about that host path. They do not demonstrate a crash boundary for the proposed claims rewrite.

First trace the actual admitted operation to its durable commits. If acceptance and application commit together, test either side and mark pending unreachable on that path. If separate, require a recovered pending record between them. If the boundary cannot be established, report it unknown. Never create a synthetic pending state. No recovery test ran under this authorization.

## Separate reconciliation

The [candidate ledger](reconciliation.md) records the independently frozen expectations, local Echo fixture changes and successful offline runtime verification. The owner subsequently accepted Gate 0 for only the two reconciled workspace vectors.
