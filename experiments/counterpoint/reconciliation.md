---
title: "Gate 0 — Workspace compatibility reconciliation"
summary: Four candidate artifacts match and both independent substitution controls pass. Echo runtime admission remains unverified.
type: reference
visibility: public
created: 2026-12-15T13:12:23Z
---

# Gate 0 — Workspace compatibility reconciliation

**Blocked pending runtime verification and owner acceptance.** The [initial diagnostic](gate-0.md) remains the baseline. The separate 3/3/2-hour authorization covered test materials only. No budget transfers to the claims pilot. Gates 1–5 remain closed.

## Candidate ledger

Ambyte stayed at `0d43e29c8093dd86d5a077c3e8806530b9c3551a`. Echo's isolated local branch `test/claims-compat-0003` starts at `d35b68a24e35fa89bec46b2b88e59d343d1e457e`. Commit `227c3f4b` froze expectations before commit `48b03fe8` imported the two families and added checks. Neither main checkout changed.

| Phase | Limit | Evidence | Verdict |
| --- | --- | --- | --- |
| A. Contract | 3 h | Six resources, two lawpack manifests, one target profile and explicit request vectors | Frozen before import |
| B. Fixtures | 3 h | Four byte matches, four sidecar matches, ten historical files preserved exactly | Candidate prepared |
| C. Verification | 2 h | Eight offline artifact tests passed. Both Rust test binaries blocked before compilation | Incomplete |

*Table 1. All work stayed within the separate phase limits. No approval follows from a file comparison.*

## Independent evidence

The oracle in Echo's `scripts/tests/claims_resource_oracle.mjs` validates the canonical subset used by these fixtures and independently computes each SHA-256 digest over the encoded tuple of frame, domain and resource value. It checks the reviewed coordinates, kinds, root types, law bindings and source declarations. It reads no admitted request to choose an expected identity. The Rust profiles bind the operation and resources independently. The reconciliation law uses Echo's coordinate-bound BLAKE3 identity, while input and settlement use direct schema digests.

For both observation and patch, the artifact suite checked the source Core link, operation, schemas, law, field selectors, budgets and target profile. Each historical named byte alias resolves to the candidate's inline bound. Observation allows 1024 payload bytes and patch allows 65536. Authority and basis retain a structural maximum of 32 bytes. Runtime admission must enforce exactly 32. The two integer fields remain U32 and U64.

For each family the negative control changed a required input field name without changing the schema coordinate. It recomputed the resource hash, rewrote both compiler artifacts in memory and rebound the Target IR source Core hash. A test profile pinned to that same wrong hash passed the agreement check. The frozen expectation rejected it. Both mixed-generation directions also failed the independent source Core check.

These controls operate on decoded artifacts. They do not demonstrate that Echo executed or rejected either mutation. The decoded expressions agree with the fixture contract. Evaluation of those expressions against runtime inputs, full admitted request equality and boundary rejection remain unverified.

## Reproduction and next decision

From the isolated Echo checkout, set `AMBYTE` to the candidate Ambyte checkout. Node 26.13.1 ran the first two commands. Rustfmt 1.96 toolchain checks and Markdown checks passed. The locked Cargo command stopped before compilation both before and after import.

```sh
node scripts/tests/claims_resource_oracle.mjs "$AMBYTE"
node scripts/tests/claims_artifacts_test.mjs "$AMBYTE"
cargo test --offline --locked -p warp-core --test bounded_workspace_observation_tests --test bounded_workspace_patch_tests -- --test-threads=1
```

Cargo 1.96.0 reported the following error.

```text
error: failed to download `blake3 v1.8.2`

Caused by:
  attempting to make an HTTP request, but --offline was specified
```

The local cache contains 1.8.5. Substituting it would change the locked experiment. The first missing package may mask others. Supply a verified offline cache for Echo's existing lockfile or separately authorize fetching those exact locked dependencies. Rerun the focused tests unchanged and inspect both admission vectors, length and budget refusals and mixed-generation results. Stop if this requires any production or policy change.

No dependency, compiler, runtime or production profile changed. No network, publication or merge occurred. Keep Gate 0 blocked until the missing evidence is reviewed.
