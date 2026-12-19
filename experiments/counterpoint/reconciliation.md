---
title: "Gate 0 — Workspace compatibility reconciliation"
summary: Both workspace vectors passed runtime verification. Gate 0 awaits owner acceptance.
type: reference
visibility: public
created: 2026-12-15T13:12:23Z
---

# Gate 0 — Workspace compatibility reconciliation

**Gate 0 accepted on 2026-12-15 for these two workspace vectors only.** Runtime verification passed on 2026-12-15. The [initial diagnostic](gate-0.md) remains the baseline. The separate 3/3/2-hour authorization covered test materials only. No budget transfers to the claims pilot. Gates 1–5 remain closed.

## Runtime verification addendum

The owner authorized two additional hours for locked acquisition and focused tests. The only network exception was one Cargo fetch. Execution resumed offline immediately. The candidate passed unchanged before any test edits. This result is limited to two workspace requests.

| Input | Tested identity |
| --- | --- |
| Ambyte | `0d43e29c8093dd86d5a077c3e8806530b9c3551a` |
| Echo production base | `d35b68a24e35fa89bec46b2b88e59d343d1e457e` |
| Frozen expectations | `227c3f4bec1763c4415dffeaf9a1bd00e96a62a3` |
| Unchanged candidate | `48b03fe89eb983cf4ef29c5675ef49db29d71242` |
| Expanded tests only | `5739b8e785060ab22d64d15849319b36af08bbfa` |
| Cargo.lock SHA-256 before and after | `a9091b2b313189bbe2c5e4f3cf59232db3f59ce2c144cd0e55fd99b490f43d18` |
| Observation request ID | `46d5d234ef1b834578b29db2f94bbc3a61c81510762c70464494c22ba1a221cd` |
| Patch request ID | `1fbb8c13c18f5b68c94a47111a9ab490060a2aa959e70f8d75fbd8737e2e01ff` |

*Table 1. The [pin record](compatibility.json) gives the four matching artifact hashes and declared identities in the Ambyte entries. Its Echo entries remain the historical baseline.*

The exact-vector tests compared both decoded requests with the frozen contract, including the original bytes, worldline, operation, resource identities, authority, basis and budgets. Independent test code framed the fields and recomputed both request IDs. The observation vector encodes a read of src/lib.rs. The patch vector uses an opaque empty map to test transport. The patch suite separately exercised real patch payloads on disposable files.

### Command outcomes

Cargo 1.96.0 fetched 83 archives with `cargo fetch --locked`. Independent SHA-256 checks of all 236 registry archives matched Cargo.lock before and after execution. The missing BLAKE3 dependency resolved at 1.8.2. No version, lockfile, manifest or production source changed.

Run the following from Echo with the candidate Ambyte checkout designated by AMBYTE. The tests used one build job, no incremental compilation and the existing Rust 1.96.0 toolchain.

```sh
export CARGO_NET_OFFLINE=true CARGO_INCREMENTAL=0 CARGO_PROFILE_TEST_DEBUG=0 CARGO_BUILD_JOBS=1
cargo test --offline --locked -p warp-core --test bounded_workspace_observation_tests --test bounded_workspace_patch_tests -- --test-threads=1
node scripts/tests/claims_resource_oracle.mjs "$AMBYTE"
node scripts/tests/claims_artifacts_test.mjs "$AMBYTE"
cargo clippy --offline --locked -p warp-core --test bounded_workspace_observation_tests --test bounded_workspace_patch_tests -- -D warnings
```

The unchanged Cargo run passed 28 observation and 17 patch tests. The final run passed 31 and 20 respectively. The resource oracle passed and Node passed 10 artifact tests including the original eight controls. Clippy initially rejected diagnostic stderr output. Replacing it with assertions on the recorded IDs preserved the independent calculation. Final Clippy, rustfmt and diff checks passed.

### Where invalid inputs stop

The Node structural check evaluates the declared maxima from decoded Core. Rust separately sends each boundary directly to Echo. These are independent observations. The structural check used decoded artifacts. Runtime tests used disposable local fixtures.

| Input | Structural result | Echo result |
| --- | --- | --- |
| Authority and basis separately, both families, 0 or 31 bytes | Within maximum | Admission rejects each with `InvalidRuntimeValue` |
| Same fields, 32 bytes | Within maximum | Admission accepts and preserves exact bytes |
| Same fields, 33 bytes | Exceeds maximum | Direct admission rejects with `InvalidRuntimeValue` |
| Observation payload 1023 / 1024 / 1025 | Within / within / exceeds | Accept / accept / `InvalidRuntimeValue` |
| Patch payload 65535 / 65536 / 65537 | Within / within / exceeds | Accept / accept / `InvalidRuntimeValue` |
| Attempts 0 / 2 | Both fit U32 | Protocol rejects with `EmptyBudget` / `UnsupportedAttemptBudget` |
| Settlement budget 65537 | Fits U64 | Admission rejects with `InvalidRuntimeValue` |
| Old Core with new Target IR or the reverse | Broken source binding | Admission rejects with `CoreDigestMismatch` |
| Input schema changed only in Target IR | Disagrees with Core | Admission rejects with `TargetDerivationMismatch` |
| Wrong input schema in both artifacts, source digest rebound | Internally coherent | Admission accepts. Both independently pinned adapters reject with `ProfileMismatch` |

*Table 2. Payload limits apply to transport. Acceptance at this layer makes no claim about the payload's application semantics.*

The two substituted resources changed a required field name under the same coordinate. The independent oracle rejected each despite agreement with a matching wrong profile. Echo's generic admission verifies internal agreement. The independently established adapter profile enforces the intended resource choice. The patch target retained its original bytes.

### Remaining decision

The candidate supplies evidence for these fixture families only. No compatibility claim extends to arbitrary lawpacks, native claims rewrites, recovery, production profiles or journal adoption. No publication or merge occurred. The owner accepted the five revisions in Table 1 and authorized generation only. Gates 2–5 remain closed.

## Initial offline candidate ledger

Ambyte stayed at `0d43e29c8093dd86d5a077c3e8806530b9c3551a`. Echo's isolated local branch `test/claims-compat-0003` starts at `d35b68a24e35fa89bec46b2b88e59d343d1e457e`. Commit `227c3f4b` froze expectations before commit `48b03fe8` imported the two families and added checks. Neither main checkout changed.

| Phase | Limit | Evidence | Verdict |
| --- | --- | --- | --- |
| A. Contract | 3 h | Six resources, two lawpack manifests, one target profile and explicit request vectors | Frozen before import |
| B. Fixtures | 3 h | Four byte matches, four sidecar matches, ten historical files preserved exactly | Candidate prepared |
| C. Verification | 2 h | Eight offline artifact tests passed. Both Rust test binaries blocked before compilation | Incomplete |

*Table 3. All work stayed within the separate phase limits. No approval follows from a file comparison.*

## Initial independent evidence

The oracle in Echo's `scripts/tests/claims_resource_oracle.mjs` validates the canonical subset used by these fixtures and independently computes each SHA-256 digest over the encoded tuple of frame, domain and resource value. It checks the reviewed coordinates, kinds, root types, law bindings and source declarations. It reads no admitted request to choose an expected identity. The Rust profiles bind the operation and resources independently. The reconciliation law uses Echo's coordinate-bound BLAKE3 identity, while input and settlement use direct schema digests.

For both observation and patch, the artifact suite checked the source Core link, operation, schemas, law, field selectors, budgets and target profile. Each historical named byte alias resolves to the candidate's inline bound. Observation allows 1024 payload bytes and patch allows 65536. Authority and basis retain a structural maximum of 32 bytes. Runtime admission must enforce exactly 32. The two integer fields remain U32 and U64.

For each family the negative control changed a required input field name without changing the schema coordinate. It recomputed the resource hash, rewrote both compiler artifacts in memory and rebound the Target IR source Core hash. A test profile pinned to that same wrong hash passed the agreement check. The frozen expectation rejected it. Both mixed-generation directions also failed the independent source Core check.

These controls operate on decoded artifacts. They do not demonstrate that Echo executed or rejected either mutation. The decoded expressions agree with the fixture contract. Evaluation of those expressions against runtime inputs, full admitted request equality and boundary rejection remain unverified.

## Initial offline attempt (superseded)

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

The initial attempt used no network and changed no dependency, compiler, runtime or production profile. No publication or merge occurred. Keep Gate 0 blocked until the missing evidence is reviewed.
