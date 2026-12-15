---
title: "RFC 0003 — A claims lawpack for programmable orchestration"
summary: Compile one claims contract through Wesley, admit graph rewrites in Echo and verify what each observer can establish.
type: decision
visibility: public
status: accepted
created: 2026-12-15T12:53:46Z
---

# RFC 0003 — A claims lawpack for programmable orchestration

An agent asserts that review passed for revision R. Alice sees a signed pass for R. Bob sees the same pass and a conflicting signed failure for the same review attempt. Can Alice establish that someone reported a pass? Yes. Can Bob establish that the review passed? The two receipts disagree. Can either observer merge R on the strength of that assertion alone? No.

The proposed first implementation must demonstrate all three answers from one execution history. A second history that omits the private failure must look identical to Alice.

## Approved design direction

Adopt a single application-owned GraphQL schema as the authoritative source of the structural contract. Compile it through Wesley to an Ambyte lawpack and Rust and TypeScript bindings. Express claim operations in Ambyte, submit them to Echo for admission and execute admitted operations as native WARP graph rewrites. Prove the design with one offline example before proposing a port of Baton.

[ADR 0003](../adr/0003-claims-lawpack.md) approves design direction only. The semantic contract also includes reviewed operation bodies, applicable laws and independent behavioral expectations. Implementation needs a separately scoped decision. This proposal leaves [Counterpoint](0001-counterpoint.md), [Evidence Sufficiency](0002-evidence-sufficiency.md) and [the Study 3 restrictions](../adr/0002-evidence-sufficiency.md) intact. It grants no production, compiler, runtime, publication or external effect authority.

## Architecture

The long-term proposal is to write Baton's orchestration logic in Ambyte. An agent observes an authorized graph projection, writes a program using available lawpacks and submits it for admission. Baton can itself follow that loop. Echo must remain able to reject a replacement coordinator under rules the replacement cannot change.

```text
Application-owned claims.graphql
             |
         Wesley IR
             +----> Rust bindings
             +----> TypeScript bindings
             +----> Ambyte lawpack declarations
                              |
Agent or Baton program + claims operations
                              |
                 Echo admission and execution
                              |
                  Native WARP graph history
                              |
            Authorized projection and witness
                              |
                   Independent verifier
```

*Figure 1. The build produces several views of one contract. Execution produces evidence for a separate verification step.*

Aion informs which histories an observer can distinguish. Contextual Claims defines what follows from the evidence. Counterpoint defines alternatives, the comparison objective and stopping obligations. SLAPS owns scheduling policy and chooses which eligible work to evaluate next. Axio applies acceptance policy. Baton coordinates the operation. Parley-vous can carry invocation evidence, and Bijou can present an authorized projection. These roles require no direct runtime dependency on every participant.

Following HEXAGON, the claims API exposes domain operations. Echo handles admission, transitions and recovery behind a port. Clients need no access to runtime storage. The independent verifier must work with the witness and its own trust inputs while Echo is offline.

## Scheduling the pursuit of evidence

Keep semantic precedence, scheduling order and causal execution order separate. Counterpoint fixes the candidate domain, authoritative tie order and question. Contextual Claims evaluates the evidence. If a judgment is underdetermined, an evaluator may identify a missing observation within the observer's disclosure rights. Baton may turn that gap into a work obligation after checking authority, basis, budget and existing requests. The gap itself grants no authority.

SLAPS may rank eligible work by predicted quality, cost, information gain or a likely counterexample. Baton reserves resources and dispatches. Echo admits and witnesses authorized computation. The evaluator then revisits the question. Record the dependency on the new evidence. With no eligible work or remaining budget, report the qualified conclusion. Neither a heuristic nor exhaustion establishes anything stronger.

Suppose A, B and C have canonical priority in that order. SLAPS chooses C, B, A. C attains the proven lower bound of zero. That settles whether C is optimal. It leaves the canonical winner open until earlier ties are excluded or resolved. If B scores one and A scores zero, A wins. Reordering work must never change the comparison rule. A rejection may likewise settle eligibility while diagnostic obligations remain open.

This loop can generate new work during review, recovery or verification. It adds no second scheduler and authorizes no scheduling integration in the generation pilot.

### Requirement for a future coordination RFC

Bound repeated evidence requests. Distinguish new, in-flight, completed but insufficient, authority-blocked and changed-basis obligations. Deduplicate outstanding work by question, domain, basis and required observation. Record the outcome of a completed attempt. Redispatch an exhausted obligation only after a material change to evidence, basis, method or authorized retry conditions, with a fresh budget and authority check. Otherwise retain the qualified answer. This requirement adds no work to the generation pilot.

## Baton as an Ambyte program

Consider a coordinator waiting for an independent review. An operation node names its task, current revision and applicable policy. A review obligation points to that revision. A receipt about a superseded revision remains in history but cannot discharge the current obligation.

1. Baton reads the operation through its authorized aperture. The claims API establishes which receipt applies and whether the evidence conflicts.
2. Axio evaluates the obligation under the pinned acceptance policy. Baton records the judgment and its evidence references. Unresolved evidence leaves the obligation open.
3. SLAPS selects eligible follow-up work. Baton proposes an assignment against the observed basis. Echo checks admission and enforces the allowed transition. A changed revision requires fresh evaluation.
4. An agent proposes a different coordination program. Counterpoint runs each admitted policy on a separate strand from the same basis, using recorded external responses where applicable. A missing response leaves that branch unresolved.
5. Compare decisions, outstanding obligations and costs. Preserve each program identity, input frontier and stopping reason. Installing a successor requires an independent grant bound to the selected program and basis.

Before comparison, bind the incumbent policy or an independently authorized evaluation policy to the basis. Freeze the success definition, outstanding obligations, rubric, required evidence, installation authority and admission rules. A candidate cannot change these constraints. A separate Baton RFC must test attempts to redefine completion, drop an obligation, replace the rubric, dispatch a simulated assignment or assert installation authority. Each must leave the governing constraints and live state unchanged.

An operation can therefore test a proposed change to its own coordinator while the installed coordinator continues to govern the operation. Simulated assignments must remain isolated from live workers. Admission to a speculative strand confers no authority to install code, dispatch real work or alter the admission policy.

## Current boundary

The [Study 3 declarations](../../experiments/counterpoint/sufficiency/schema/claims.amblicit) describe syntax nodes and edges. The [parser](../../experiments/counterpoint/sufficiency/claim.ts) demonstrates a bounded language using Git Warp. Its measurements cannot establish Echo execution, durability or performance.

Git Warp serves disconnected peers reconciling independent histories. This proposal targets simulation, with Echo responsible for admitted computation and write-ahead logging. The pilot must exercise that path. A direct store mutation or an alternative backend cannot satisfy the execution criterion.

The Wesley emitter, directives and operation names below are proposed interfaces. Ambyte's lawpack authoring process distinguishes declarations from provider execution. Echo also distinguishes operations that import executable meaning from a lawpack from programs compiled from Edict source. A source program may bind no runtime lawpack resource. Record the actual execution path and verify its relationship to the contract outside the package when necessary. Never invent a runtime binding.

## One contract and several projections

The application owns the schema, semantic version, operation bodies and independently reviewed examples. The following SDL fragment illustrates a proposed Wesley profile. Directive definitions and scalar codecs belong to the versioned profile.

```graphql
scalar Revision
scalar SourceRef

type AssertionOccurrence @node {
  id: ID!
  root: Atom! @edge(name: "anchors")
}

type Atom @node {
  id: ID!
  revision: Revision!
  attempt: ID!
  passed: Boolean!
}

type Observation @node {
  id: ID!
  source: SourceRef!
  reports: Atom! @edge(name: "reports")
  supports: [AssertionOccurrence!]! @edge(name: "supports")
  contradicts: [AssertionOccurrence!]! @edge(name: "contradicts")
}

type Mutation {
  assertReview(revision: Revision!, attempt: ID!, passed: Boolean!): AssertionOccurrence!
    @capability(name: "claims.assert")
  attachReceipt(claim: ID!, source: SourceRef!): Observation!
    @capability(name: "claims.attach")
}
```

The fragment restricts the root to one atom for the pilot. A source reference must resolve to independently authenticated fixture evidence. The caller cannot choose a receipt's polarity, provenance or visibility. The operation compares the receipt to the proposition under the pinned rule.

Wesley must preserve stable type and operation identities, edge direction, cardinality, ordering, scalar bounds, nullability, capability requirements and declared effects in a versioned intermediate representation (IR). Reject any unsupported construct before emitting a usable bundle. A relation must survive compilation as a relation. A list of references cannot silently become an embedded document.

| Output | Required content |
| --- | --- |
| Ambyte | Lawpack vocabulary, operation signatures, capability and effect declarations |
| Rust and TypeScript | Typed identifiers, request builders, result decoders and read projections |
| Build manifest | Source, profile, IR, emitter, compiler, dependency, lawpack, executable and target identities |
| Conformance artifacts | Portable examples and expected rejection cases for each target |

*Table 1. Required projections of the application contract.*

Keep behavior that SDL cannot express in reviewed Ambyte source. Link each operation identity to its implementation and verify the signature and effect envelope. A manifest records provenance. It cannot establish behavioral equivalence by itself.

Build twice from pinned inputs and compare canonical artifact digests per target. Check regenerated files against committed outputs. Run cross-language round trips and independent golden cases, including reversed edges, omitted required fields, unknown variants and out-of-range values. Require explicit compatibility review for a changed meaning even when the wire shape stays identical. Retain old contracts for historical replay.

## Domain operations and primitive effects

The application SDL owns vocabulary, structure and operation signatures. Wesley projects those declarations. Reviewed Ambyte intents implement domain behavior and invariants. A lawpack declares the vocabulary and primitive effects. A digest-pinned target adapter maps those effects to supported intrinsics. Echo admits computation, executes it and witnesses transitions.

Treat assertReview and attachReceipt as domain operations composed from primitives. Declare the actor capability, causal basis, reads, writes, effect composition and resource budget separately. The permission to attach a receipt does not name its footprint. Agents may propose domain requests. Direct primitive writes to protected claims and provenance are outside their grants. The [revised profile](../../experiments/counterpoint/generation/prerequisites/README.md) describes the enforcement obligations still to prove.

## Native claims and semantic operations

Parsing a valid claim must produce a proposed graph rewrite. Successful execution adds an occurrence, an anchor and typed syntax nodes and edges atomically. A rejected parse or denied execution adds no claim facts. A denial may leave separate audit evidence.

For a compound expression, each scope, connective and atom has its own identity. Body and condition edges preserve roles. Item and option edges preserve order with explicit ordinals. Each assertion must have a fresh occurrence identity distinct from its proposition. Ten distinct assertions can share one proposition and one source. Count independent provenance separately. Never store a serialized claim tree inside a node. Artifact encoding is independent of graph topology.

```text
occurrence K ──anchors──────> atom P (R, attempt 7, passed)
receipt S ──reports────> atom P
receipt S ──supports───> occurrence K
receipt F ──reports────> atom N (R, attempt 7, failed)
receipt F ──contradicts─> occurrence K
```

*Figure 2. Bob can traverse both receipts. Alice can traverse S only.*

The pilot exposes assertion, receipt attachment, projection, evaluation and witness construction. The last three are read-only. Reject a receipt for a different revision or attempt. Replaying the same submission must preserve the original result without duplicating facts. A reused identity with changed content must fail. Later extensions may add qualification, challenge, derivation and retraction while retaining history.

## Authority and recovery

Pin the authorized basis, program, target profile, allowed effects, observation policy and resource limits before admission. Echo decides whether to admit the submitted program. A graph assertion about a grant cannot create a grant. Reject unauthorized writes, stale bases and unrecognized dependencies. Recheck the applicable authority at any consequential boundary.

The pilot performs no external action. In a future integration an admitted program could construct a request. Echo would record and schedule it. A credentialed adapter would perform the action and return settlement evidence. A recovered pending request establishes acceptance only. Keep the operation's promotion slot occupied until settlement or durable proof of no effect together with fencing of every outstanding writer. Restored bytes alone prove neither.

Historical replay reconstructs the recorded decision at its frontier. Counterfactual evaluation reads retained evidence under a different rule and identifies its derived result separately. Re-execution requires fresh authority. No replay may repeat an external action.

## Observer contract

Bind every query to the proposition, authorized domain, observation frontier, policy and decision rule. In this fixture, a single authoritative source issues one final Boolean result per revision and attempt. Its valid final receipts constrain that result. An agent's assertion alone imposes no such constraint.

| Evidence visible at the frontier | Query | Expected judgment |
| --- | --- | --- |
| K only | Did attempt 7 pass? | Underdetermined |
| K and S | Did attempt 7 pass within Alice's domain? | Established true |
| K and S | Was a pass reported? | Established true |
| K, S and F | Was a pass reported? | Established true |
| K, S and F | Was a failure reported? | Established true |
| K, S and F | Were conflicting final results reported? | Established true |
| K, S and F | Did attempt 7 pass within Bob's domain? | Inconsistent |
| K and F only | Did attempt 7 pass? | Established false |
| Tampered S | Does this witness establish a pass? | Invalid witness |
| Alice requests a prohibited global evaluation | Did it pass globally? | Denied |

*Table 2. Expected answers under the fixture's single-result rule.*

Compute admissible completions separately for each proposition and applicable rule. Both authenticated reports can exist together. Only the single-result constraint on the underlying outcome is inconsistent. Given both reports, the policy requiring an uncontested pass fails. Bob still needs separate promotion authority and cannot promote under that failed policy.

Every consequential policy must specify its required evidence domain before evaluation. Alice may display her local judgment, record the report or request further evaluation. Global promotion requires coverage of the designated acceptance domain independently of Alice's visibility. If that coverage is missing, hold the decision without revealing hidden evidence.

Check permission before revealing evidence. Validate witness structure and authenticity before reasoning. Zero admissible completions means inconsistent. Otherwise, agreement across every completion establishes the answer and disagreement leaves it underdetermined. A permitted query about a recorded report can use that report directly without assuming the reported result was correct.

The witness must carry the scoped query, rule identity, authorized frontier, supporting graph facts, provenance and any required closure proof. Supply trust anchors independently. A producer cannot prove completeness by signing an arbitrary subset. If no trusted scoped commitment is available, withhold conclusions that require closure.

Apply visibility before assigning public identifiers, ordering, counting or computing commitments. Test paired histories with and without F. Alice's encoded response, length, identifiers, ordering, explanations and commitments must match byte for byte. Bob's judgment must change. Rewinding before F must remove its influence. Report timing leakage separately. Byte equality alone gives no timing guarantee.

## Acceptance experiment

The [separate pilot proposal](0003-pilot.md) defines fixtures and stop conditions. Require gates 0 through 5 in order. Establish compiler and runtime compatibility, generate the contract, execute native graph rewrites, evaluate observer judgments, verify independently and finally test recovery. At the first failure preserve the evidence, identify the owner and leave later gates untested. No substitute backend can pass a gate.

Require zero unjustified definite answers, unnecessary refusals on the frozen answerable cases, hidden-field differences, unauthorized effects and duplicate rewrites. A blocked gate leaves the dependent claim untested. Passing this example would demonstrate feasibility for the stated vocabulary and fault model only.

## Consequences and next decision

Handwritten parallel schemas would simplify an initial demo but leave each application responsible for detecting drift. Generating every verifier from one compiler would spread a shared semantic defect. The proposed compromise shares the contract and maintains an independent behavioral oracle.

If the pilot passes, consider a second RFC for a single Baton transition expressed in Ambyte, such as advancing a task after a review receipt. Compare two admitted coordination policies on a shared basis without granting either policy authority to promote itself. Defer the full coordinator, journal adoption, live adapters and migration of other applications to separate decisions.
