---
title: Counterpoint feasibility results
summary: Compare sequential fallback and ranked proposals on ten frozen link repairs.
type: reference
visibility: public
created: 2026-12-15T11:43:35Z
---

# Counterpoint feasibility results

Keep sequential fallback as the comparison baseline. Ranking five proposals reached the ten percentage point improvement threshold on the [frozen cases](corpus.json). One explicit operator preference accounts for the entire gain. No production change or journal adoption follows from this study.

## What changed the decision

Table 1 counts acceptable outcomes across the same ten cases at each width. Each column uses the same proposal order and aggregate ceiling for all strategies. A safe hold contributes zero.

| Strategy | One | Three | Five | Attempts at five |
| --- | ---: | ---: | ---: | ---: |
| Single shot | 4 | 4 | 4 | 10 |
| Sequential fallback | 4 | 6 | 6 | 21 |
| Ranked, serial or parallel | 4 | 6 | 7 | 46 |

_Table 1. Ten repetitions per configuration measure timing variation. The study has ten distinct cases._

Fallback stopped at A in the override case. The operator requested C, the fifth proposal. Only ranking at width five had evaluated C. Excluding this case, both strategies accepted six of nine. A useful next control would evaluate the requested proposal first when the preference is already known.

In the fail-first, inferior and lost-settlement cases, ranking chose A at 17 changed bytes instead of C at 41. This measures the frozen rubric. No reader judged wording quality. Both strategies held on all-invalid proposals, correlated failure and basis drift. Ranking skipped four duplicates and assessed 18 invalid proposals at width five. Fallback assessed 13 invalid proposals.

## Cost and uncertainty

Table 2 reports median process CPU and elapsed milliseconds per ten-case batch at width five. Each cell lists CPU followed by elapsed time. Cold means the first batch in a fresh interpreter after imports. Warm means the second batch in that process. Neither resets the OS cache.

| Context and batch | Fallback | Serial ranking | Three-worker ranking | Parallel CPU / fallback |
| --- | ---: | ---: | ---: | ---: |
| Small cold | 23.40 / 25.02 | 29.45 / 31.28 | 36.82 / 30.41 | 1.57× |
| Small warm | 21.63 / 23.21 | 27.83 / 29.69 | 34.23 / 27.98 | 1.58× |
| 64 KiB cold | 35.92 / 38.09 | 43.33 / 45.24 | 50.57 / 42.55 | 1.41× |
| 64 KiB warm | 33.35 / 35.20 | 40.51 / 42.39 | 47.90 / 40.21 | 1.44× |

_Table 2. Costs include local evidence capture and exclude interpreter startup, supervisor monitoring and cleanup._

Parallel ranking used more CPU and took longer than fallback in all four comparisons. Its modest elapsed advantage over serial ranking came at higher CPU cost. Width five had different quality, so it cannot establish a saving at equivalent quality.

For cold parallel batches, each additional proposal position above width one cost 4.33 ms CPU and 376 logical bytes across the small batch. Padding each file raised those estimates to 5.72 ms and 590,200 bytes. The reference copies unchanged context. The no-edit control wrote ten files in 1.74 and 1.67 ms cold respectively. No Echo fork latency, graph scaling or economic crossover was established.

The [compatibility record](compatibility.json) shows four mismatches in artifact bytes and declared identities across the Ambyte and Echo pins. The producer gate stopped before decoded request comparison. Semantic equivalence, relative recovery and both 2× adoption bounds remain untested. The proposals were authored fixtures. No inference ran and no matched model captures were available to estimate shared reasoning savings.

## Recovery and limits

Thirteen local tests passed. They cover competing claims, stale writers, changed selection, an unresolved slot with original bytes, missing or damaged evidence, basis drift and interruptions around settlement. Two early failures exposed a reusable writer permit and a truncated claim. The repair ties dispatch to the claiming instance and checks an atomic journal head. The initial launcher lost failure evidence on cleanup. A deliberate deadline stop after repair retained 16 journals and 16 observations.

The reference assumes one private directory per operation, trusted fixture grants and cooperating writers. SQLite serializes the check and replace sequence. A retained hard link identifies the replacement after settlement loss. Version one checked the original identity and bytes, absence of replacement proof and a new writer epoch. These observations alone cannot establish absence of effect. The [second study](second-study.md) supersedes this release rule with durable proof that dispatch never occurred. Fault tests use exceptions and reopened connections. They establish no power-loss guarantee or protection against an independent writer racing the final replace. Historical replay verifies the choice from saved scores. It does not rerun the evaluator. Counterfactual selection returns an in-memory result linked to the parent digest.

All 520 measured batches completed, including 40 no-edit controls. No duplicate promotion, unauthorized effect or historical disagreement was observed in the exercised paths. The worker peak stayed below 31 MiB. Warm RSS includes the cold high-water mark. The launcher samples parent plus worker RSS and temporary disk use at conservative stop thresholds of 1 GiB and 512 MiB. Sampling cannot certify instantaneous aggregate peaks. The operator comprehension check is separate from these mechanical results.

## Reproduce the comparison

Use macOS with sandbox-exec and Python 3.12 or later. The measured host ran arm64 macOS 26.6 and CPython 3.13.15. Run from this directory with a fresh output path. Listing 1 runs the tests and the [precommitted protocol](protocol.md) without network access in the workers.

```sh
python3 -B guard.py test
python3 -B guard.py measure > rerun.ndjson
python3 -B summarize.py < rerun.ndjson
```

_Listing 1. The launcher stops on failure and reports the retained scratch directory._

The [raw batches](measurements.ndjson) store choice, acceptance, byte cost and unique attempt count in corpus order. A choice on the drift case is a recommendation only. The [summary](medians.csv) reports maximum worker RSS, median CPU, elapsed time and retained logical file sizes counted once per hard-linked target. Extra columns divide the difference from width one by the number of additional positions. Zero at width one denotes the baseline. A negative single-shot difference reflects timing noise.

The [owner decision](../../docs/adr/0001-counterpoint-study.md) remains in force. The study finished before the eight-hour checkpoint. Keep Baton issues 11 and 14 open.

## Replication with independent quality scoring

The first run informed the [editorial rubric](protocol.md#second-comparison), frozen at commit `3083b80` before the second run. All 520 [replication batches](replication.ndjson) reproduced the original case outcomes, choices, edit costs and attempt counts. Table 3 gives best acceptable selections divided by cases with a solution available in the prefix. A skipped solution counts as a miss.

| Strategy | One | Three | Five |
| --- | ---: | ---: | ---: |
| Single shot | 4/4 | 2/6 | 2/7 |
| Sequential fallback | 4/4 | 4/6 | 3/7 |
| Ranked, serial or parallel | 4/4 | 6/6 | 7/7 |

_Table 3. Both A and E earn full credit when available and allowed. A higher width can raise the quality standard._

Reject, correlated failure and drift have no acceptable option at any width. Override also drops out at widths one and three. Fail-first and cheapest-invalid drop out at width one. At width three both fallback and ranking accepted six cases. Ranking improved the label in inferior and lost-settlement. At width five it also improved fail-first and honored the override. Among the six cases both accepted at width five, ranking scored six best selections and fallback three.

The [replication measurements](replication.csv) show 43–57% higher median total CPU for parallel ranking than fallback at width five. No equivalent-quality savings claim follows. The [retrospective grades](grades.ndjson) cost 0.676 ms CPU and 0.6865 ms elapsed in total across 30 grading passes, excluding input parsing and output serialization. These costs stay outside strategy timings. Reproduce the scores with `python3 -B quality.py < replication.ndjson`. Timing fields vary. The expanded suite passed 16 tests.

The scorer uses link wording independently of edit distance, but the same few labels recur across cases. This result supports a comparison on unseen material with a rubric chosen before seeing proposals. It does not establish a general benefit for agent work.
