---
title: Counterpoint second study
summary: Adaptive exploration matched exhaustive selection with 71 fewer attempts across 36 synthetic cases at width five.
type: reference
visibility: public
created: 2026-12-15T11:54:00Z
---

# Counterpoint second study

At width five, adaptive exploration chose the same 36 winners as exhaustive ranking in 109 attempts instead of 180. It used 39% less median CPU. Preference-first fallback accepted all 36 with 44 attempts, but selected only 17 of the best available proposals. The owner still decides whether to proceed. No production deployment, journal adoption or live integration follows.

The [protocol](second-protocol.md) was frozen at `428f7c5` before proposal generation. All three tracks finished within the first eight hours and their individual ceilings. The study used local fixtures and pinned objects only. Baton issues 11 and 14 remain open.

## Owner ruling

Accepted for this synthetic domain. Retain fallback as control, preference-first as the economical acceptance baseline, adaptive as a proof-based strategy and exhaustive ranking as the reference. Journal v2 supports the tested local recovery cases. Historical evidence retains its original strength. A new journal cannot grant an old claim a non-dispatch witness. General recovery and production adoption remain open. [Gate 0](reconciliation.md) supersedes the historical mismatch only for the two reconciled vectors.

## A. How much should we spend after the first pass?

Table 1 compares serial execution of four policies over the same ordered prefixes. Acceptance counts all 36 tasks. Best counts only solvable prefixes. CPU and elapsed are median microseconds per batch of 36. Unit costs divide batch CPU by the corresponding successes. The final column gives the median of ten paired CPU differences, adaptive minus the row policy, in microseconds.

| Width | Policy | Accepted | Best | Attempts | CPU | Elapsed | CPU/accepted | CPU/best | Paired Δ |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Fallback | 23 | 23/23 | 36 | 44.5 | 44.6 | 1.94 | 1.94 | +2 |
| 1 | Preference-first | 23 | 23/23 | 36 | 45.5 | 45.8 | 1.98 | 1.98 | +1 |
| 1 | Adaptive | 23 | 23/23 | 36 | 46 | 46.2 | 2.00 | 2.00 | 0 |
| 1 | Exhaustive | 23 | 23/23 | 36 | 44.5 | 45.2 | 1.94 | 1.94 | 0 |
| 3 | Fallback | 32 | 18/32 | 45 | 55 | 55.7 | 1.72 | 3.06 | +45 |
| 3 | Preference-first | 32 | 18/32 | 44 | 57 | 57.1 | 1.78 | 3.17 | +43.5 |
| 3 | Adaptive | 32 | 32/32 | 86 | 100.5 | 100.5 | 3.14 | 3.14 | 0 |
| 3 | Exhaustive | 32 | 32/32 | 108 | 124.5 | 125.0 | 3.89 | 3.89 | −24.5 |
| 5 | Fallback | 32 | 13/36 | 45 | 55.5 | 55.8 | 1.73 | 4.27 | +73 |
| 5 | Preference-first | 36 | 17/36 | 44 | 56 | 56.8 | 1.56 | 3.29 | +72 |
| 5 | Adaptive | 36 | 36/36 | 109 | 127.5 | 127.4 | 3.54 | 3.54 | 0 |
| 5 | Exhaustive | 36 | 36/36 | 180 | 210 | 210.4 | 5.83 | 5.83 | −81 |

_Table 1. A wider prefix can raise the best available quality. Negative differences favor adaptive. Differences between medians can differ from median paired differences._

Adaptive gained 0, 14 and 23 best selections over fallback at widths one, three and five, losing none. Against preference-first it gained 0, 14 and 19. At width five the four additional acceptances over fallback came from operator mandates. Paying 71.5 additional microseconds of median batch CPU over preference-first bought 19 better choices, about 3.76 microseconds each.

Eight width-five cases opened with a best candidate. Adaptive recorded 23 zero-loss proofs, nine mandatory winners and four exhausted prefixes. It used 37 of 60 route attempts, 29 of 60 packing attempts and 43 of 60 scheduling attempts. It never stopped on a heuristic. All proposed choices use a shared immutable input by convention. Each case trace records proposal identity and loss or a failed constraint, plus the winner and stopping reason. No proposal received write authority.

This comparison isolates policy. The scorer and selector share a deterministic loss function. With a sound bound, matching exhaustive quality is expected by construction. The uncertain part is how often the bound saves work. The 36 synthetic cases have 35 distinct bases. Routes 1 and 7 share a grid and proposals in different orders. Nine cases have known mandates. The generators use repeated patterns. These observations establish neither general agent quality nor inference savings.

The [first timing pass](selection.json) included possible cleanup from the preceding cell. The [corrected pass](selection-final.json) moved that cleanup outside the timer and reproduced every input, trace and decision. Timings cover in-memory policy evaluation only. Each measurement row records round, width, policy, CPU nanoseconds and elapsed nanoseconds. The worker peaked at 27,721,728 bytes. The retained result occupies 34,659 bytes. Retrospective scoring took 390 µs CPU and 389 µs elapsed outside the measurements. Treat microsecond differences cautiously. No model was invoked.

## B. Why the compatibility gate closed

All four files in the [pin record](compatibility.json) match the earlier compiler objects named by Echo byte for byte. The [field comparison](artifact-differences.txt) lists the decoded changes from those objects to Ambyte `0d43e29c`. Table 2 identifies each mismatch.

| Artifact | Compiler revision copied by Echo | Change |
| --- | --- | --- |
| Observation Core | `97ef5eaf` | Three repeated-byte resource digests replaced. Structural byte fields replace named aliases. Five type entries removed. |
| Observation Target IR | `97ef5eaf` | Three request digests changed along with the source Core identity. |
| Patch Core | `cf8c17f9` | Three resource digests replaced. Authority, basis and patch now use structural byte types. Five type entries removed. |
| Patch Target IR | `cf8c17f9` | Three request digests changed along with the source Core identity. |

_Table 2. Resource identities cover the input schema, reconciliation law and settlement schema. A changed request identity is enough to block the arm._

Compiler history records canonical resource binding at `8739fd71`, separation of structural and named identities at `2eb98da0` and type integrity changes at `99efde24`. Ambyte owns compiler outputs. Echo owns its imported fixture pins and admission expectations. Echo copied its documented revisions faithfully. The two sides use different generations of the contract. No evidence here identifies an Echo execution defect.

Keep the gate closed. An independently authorized refresh would need coherent compiler artifacts, reviewed identities and decoded request checks on both sides. Neither repository was changed. Runtime equivalence, fork costs and journal suitability remain unknown.

## C. When can a promotion slot reopen?

The [version two journal](journal.py) commits dispatch before any replacement. A claim that still precedes dispatch proves a compliant writer never entered the write phase. Reconciliation serializes with dispatch, invalidates the pending claim and records the proof and epoch advance atomically on release. The older journal lacks that proof. Its unresolved claims cannot be released by this implementation. Original file bytes and a missing proof file alone never authorize release.

The [process harness](death.py) ran seven boundaries ten times each. Each writer killed itself with SIGKILL. Fresh interpreters reopened the operation. The [70 traces](recovery.ndjson) show the following outcomes.

- Before claim, recovery retained the selection.
- After claim, reconciliation held first. Proof of no dispatch allowed a fresh claim in a new epoch.
- After dispatch and before replacement, the slot stayed occupied even with the original untouched.
- Immediately after replacement, recovery identified the writer through the retained hard link and patch digest. After settlement it reused the receipt.
- After replacement, another process restored the original bytes and removed the proof link. All ten attempts stayed unresolved. No retry was authorized.
- During reconciliation a second SIGKILL interrupted the database transaction. A fresh reader recovered one success in every case.

All 20 local tests passed, including a stale writer attempting dispatch after fencing. No duplicate success or unauthorized retry occurred in these trials. The restoration step deliberately simulates an external edit. The design assumes cooperating writers and an intact durable journal. It cannot defend against whole-database rollback, arbitrary external races or power loss. General coordinator recovery remains unproven.

## Reproduce

Use macOS and Python 3.12 or later from this directory. The measured host used arm64 macOS 26.6 and Python 3.13.15. Listing 1 runs the guarded local workloads. The original study's timing baseline used journal version one at `0089eb1`.

```sh
python3 -B guard.py test
python3 -B guard.py selection
python3 -B death.py
```

_Listing 1. Workers run serially with network and child forks denied. The controller monitors memory, storage, deadline and host space._

Resource sampling cannot certify instantaneous peaks. Failed runs retain private scratch evidence. The next owner decision can consider selection and recovery independently. Keep sequential fallback as the baseline.
