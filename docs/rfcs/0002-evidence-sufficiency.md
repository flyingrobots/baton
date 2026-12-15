---
title: "RFC 0002 — Counterpoint Study 3, Evidence Sufficiency"
summary: Test when Baton can stop exploring, explain a decision and let another observer verify it from a bounded witness.
type: decision
visibility: public
status: accepted
created: 2026-12-15T12:18:15Z
---

# RFC 0002 — Counterpoint Study 3, Evidence Sufficiency

[ADR 0002](../adr/0002-evidence-sufficiency.md) authorizes 24 engineering hours offline, with a checkpoint at hour eight. The experiment asks how little evidence an observer can examine and still justify a consequential decision. Production use, journal selection and live integrations remain deferred.

## The decision in one example

C passes with zero loss. The rubric proves loss cannot be negative. B remains unevaluated. Should Baton stop?

| Operator question | What the evidence permits |
| --- | --- |
| Can you give me an optimal proposal? | Yes. C attains the lower bound. |
| Would exhaustive ranking choose C? | Yes if C wins every possible tie. Otherwise B could still change the winner. |
| Is C uniquely optimal? | Open. B could tie. |
| Did every proposal pass? | Open. B could fail. |
| May I promote C? | The score supplies no authority. Check the applicable policy, basis and grant. |

_Table 1. The same observation justifies different answers as the question changes._

[Study 2](../../experiments/counterpoint/second-study.md) saved 71 of 180 evaluations at width five while reproducing every exhaustive winner. Its selector retained the first minimum in a fixed order. A later zero could tie but could never displace an earlier zero. Change the tie rule to smallest digest and that argument fails unless the remaining identities also rule out a winning tie.

**Boundedness must never silently strengthen a claim.** Baton should preserve both the answer it earned and the uncertainty it left behind.

## What approval covers

Table 2 sets independent spending limits. Each track can return a negative result. Unused hours do not transfer automatically.

| Track | Hours | Deliverable |
| --- | ---: | --- |
| A. Stopping proofs | 8 | Explicit rule assumptions, proof sketches, finite exhaustive checker and counterexamples |
| B. Observer sufficiency | 10 | Frozen histories and questions, independent oracle, witness verifier and mutation results |
| C. Witness economics | 6 | Raw paired measurements, growth curves and a substrate comparison where admitted |

_Table 2. At hour eight report time spent, frozen inputs, counterexamples, compatibility status and remaining work. Stop each track at its cap._

Carry forward the [offline limits](../adr/0001-counterpoint-study.md). Use disposable fixtures, no network, zero new inference spend, at most three concurrent attempts, 2 GiB aggregate memory and 1 GiB temporary storage per operation. Admit work only after resource checks. Stop affected runs on a limit breach, monitor failure, unexpected effect, duplicate promotion, replay disagreement or unsupported definite answer. Retain the failed evidence. Deliberately rejected mutations count as successful probes.

No live repository operations, automatic merges, product enforcement, compiler changes, runtime changes or new service dependencies. Keep Baton issues 11 and 14 open. Any action, grant, reviewer or external target described below is simulated. Approval authorizes the study only.

## A. When may exploration stop?

For a fixed question, hold the authorized basis, candidate universe, policy, ordering and consequence constant. Consider every admissible completion consistent with the evidence seen so far. For authorized evaluation and valid witnesses, an answer is established exactly when at least one completion exists and all completions agree on it. Disagreement means underdetermined. An empty set means inconsistent. Include contradictory individually valid receipts. Report structural or authenticity failure as invalid witness and unauthorized evaluation or use as denied. Neither establishes a negative answer. This applies the projection criterion from *Contextual Claims 2*, chapter 30, to a growing observation.

Prove each supported stop rule under explicit assumptions. For minimization, a passing incumbent wins if every remaining eligible candidate has a certified lower bound greater than the incumbent loss, or an equal bound and a losing tie key. A mandatory candidate can end the search only if the mandate is valid at the decision frontier, exclusive and satisfied. A bound derived from a heuristic supplies no proof.

Freeze ordered universes of one through five identities with outcomes invalid, loss zero, one or two. Enumerate completions for each prefix, including absent and exclusive preferences, first-minimum and reversed-priority ties. Compare the verifier with an independently written exhaustive oracle. Test invalid bounds, reordered schedules, duplicate identities, universe substitution and withheld candidates. Replay the 36 retained cases as regression inputs. Report the finite domain checked separately from any general proof.

### What a stopping witness carries

Bind the question and requested consequence to the operation, frontier, observer aperture, basis digest, admitted universe commitment, policy version, eligibility predicate and tie rule. Carry evaluated identities with validation receipts, incumbent and score, coverage of remaining identities, exclusion proofs, unresolved obligations and the actual termination reason. Bind every completeness or optimality judgment to the observer’s authorized quantification domain. Local optimality does not imply global optimality. A digest can bind a supplied set. Completeness requires a trusted admission record or a checked derivation of that set.

For the opening example, a verifier can accept C as optimal from its passing assessment, zero loss and a trusted nonnegative loss law. To verify the exact first-minimum winner it also needs the committed order and evidence excluding every earlier eligible tie. The verifier can leave later alternatives unopened.

Record coverage, termination and conclusion independently. A budget can expire on the last candidate. A proof can finish before coverage is complete.

| Termination | Strongest conclusion without further evidence |
| --- | --- |
| All admitted alternatives evaluated | Best eligible result or no eligible result within that universe |
| Bound or exclusive mandate proved | Only the precise query discharged by the proof |
| Budget expired | Best eligible result observed so far, if any |
| Operator stopped | Recorded choice and its observed validation status |
| Evidence unavailable | Qualified answer or unresolved obligation |
| Heuristic stopped | Policy chose to stop with residual uncertainty |

_Table 3. No row grants execution authority. A proof of optimality need not establish uniqueness or full coverage._

## B. Can another observer verify the answer?

Before implementing the verifier, commit the fixture histories, observer coordinates, expected answers, evidence obligations and scoring rules. Use an independently authored truth table for small histories and a separate full-history evaluator for generated cases. Neither may call the witness builder or verifier. Distinguish fixture ground truth from what a given observer may establish.

Table 4 defines the minimum question set. Reuse the same history across questions wherever possible.

| Question | Required distinction or mutation |
| --- | --- |
| Why did C win? | Remove the comparison rule or substitute a different tie order. |
| Could B have won? | Change one declared preference in a derived reading. Preserve the original decision and grant boundary. |
| Was exploration complete? | Pair exhaustive coverage with a proven early stop yielding the same winner. |
| Could an unseen alternative defeat C? | Remove the lower bound, weaken it or permit a winning tie. |
| Was promotion authorized then? | Exchange a valid grant for one issued later, revoked earlier or bound to another basis. |
| Did the external effect occur? | Pair no write with replacement followed by restoration. Separate dispatch, effect and settlement. |
| What could the operator establish then? | Deliver a review after the decision although its event time precedes it. |
| What can the operator establish now? | Advance the observation frontier. Recheck the earlier receipt without rewriting it. |

_Table 4. A counterfactual result never inherits the authority of its parent._

For each question construct a witness, verify it in a fresh process without the producer store, remove each dependency in turn, inject contradictory support, restrict the aperture and advance the frontier. Add twins with identical visible evidence but different hidden findings, and twins with identical approvals derived from shared versus independent sources. A missing dependency may be redundant. Record whether the answer should survive each mutation before grading.

The verifier receives a fixed trust basis, versioned laws and the authorized witness. It must check bindings and closure independently. Producer verdicts and unverified summaries cannot stand in for proof. Count any required external index, verifier state or precomputed certificate in the cost ledger. Distinguish an invalid witness from an underdetermined proposition and a denied use.

Authorization precedes lookup and ranking. Admission of the actual consequence follows judgment. Hidden evidence must not change visible identities, counts, ordering, explanations or requests for more evidence. Add a globally better candidate D visible to Bob alone. Compare Alice’s complete serialized witnesses, including commitments, identifiers, lengths and missing-evidence explanations, across the two histories. Compare timing buckets as a diagnostic and disclose any limitations. If lawful, return the missing obligation that would distinguish the remaining possibilities. Do not reveal a protected fact by naming it as missing.

### Recovery rule

Preserve [RFC 0001](0001-counterpoint.md#promotion-and-recovery) verbatim on the central invariant.

> An unresolved outcome occupies the slot. Release it only after durable proof of no effect and fencing all outstanding writers. Success consumes it permanently.

A witness that supports selection alone cannot release a slot. Include a stale writer and an unresolved dispatch in the mutation battery. Verify that both remain fenced even when a displayed target matches its original bytes.

## C. Does verification stay bounded?

Use the independent reference journal first. Echo remains blocked by the [four producer mismatches](../../experiments/counterpoint/second-study.md#b-why-the-compatibility-gate-closed). Admit an Echo arm only with matching pinned artifacts, successful admission and matching decoded requests. If the gate stays closed, publish reference results and mark every comparative Echo measure untested.

For each question start with a fixed causal dependency set. Add 0, 10, 100 and 1,000 unrelated fixture events from each of four sources separately. Use a disjoint operation, an unrelated strand in the same operation, a semantically irrelevant observation on the same strand and an irrelevant divergence from a shared ancestor. Prioritize the first two and the relevant control if time runs short. Separately grow relevant dependencies so a flat curve cannot be obtained by ignoring necessary evidence. Freeze the generator, encoding, seeds and scope before measuring. Run at least ten paired repetitions per configuration in shuffled order. Separate cold and warm processes.

Measure discovery, construction and independent verification CPU separately. Report elapsed time, peak memory, bytes read, materialized bytes, retained bytes, transmitted witness bytes and failures. Use canonical uncompressed bytes for both ratios. Report witness bytes divided by the relevant source history and, separately, by the entire padded store. Padding alone can improve the second ratio. It cannot demonstrate a better witness.

Report direct replay and witness verification against identical trust assumptions. Include setup and index maintenance separately. Publish medians, ranges and paired deltas. As a diagnostic, flag more than 2× median verification CPU at maximum irrelevant padding or any witness growth for inspection. Finite measurements cannot prove asymptotic bounds. Dependency deletion tests irredundancy. Global minimality requires a separate argument.

## Decision gate

Require zero unsupported affirmatives, unsupported negatives, unauthorized observable differences, duplicate promotions and historical replay disagreements on the frozen cases. Also require every designated decidable control to return its expected answer. Report unnecessary refusals over decidable cases and unjustified decisions over underdetermined cases by query and observer. Publish raw counts, including excluded or unrun cases. A verifier that always abstains fails.

Return separate conclusions on stopping-rule soundness, observer sufficiency and witness cost. Keep Counterpoint responsible for exploration, Axio for domain acceptance and Baton for coordination. Treat Aion and Contextual Claims as conceptual foundations. A missing observation may be described as a future SLAPS obligation. Scheduling it is outside this proposal.
