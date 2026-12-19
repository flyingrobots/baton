---
title: "Claims mapping checkpoint"
summary: "A prepared key compiles when a graph-derived key fails. Claims still needs independently verifiable evidence of membership and order."
type: reference
visibility: public
created: 2026-12-15T17:54:00Z
---

# Claims mapping checkpoint

**Gate 1 stays blocked.** The owner accepted [the link verification](modern-echo.md) at Baton `a073133` for that path only. The remaining seven hours are reserved. This mapping proposes no pin change or extension to the [frozen profile](profile.json). No Claims graph ran.

## What Jim already solves

[Jim 432](https://github.com/flyingrobots/jim/issues/432) defines the checked schedule prototype. At Jim `c03f1edfff03b066e2ccffb54350a983816ec107`, the [Rust builder](https://github.com/flyingrobots/jim/blob/c03f1edf/native/jedit-echo-host/src/rope/edit_schedule.rs) discovers boundary paths, sibling spines and required interior branches. It caps unique rows at 256, edges at 256 and expanded occurrences at 128. A separate bounded search can supply a differing byte. The [reference builder](https://github.com/flyingrobots/jim/blob/c03f1edf/tests/support/replace-range-schema-2/edit-schedule.mts#L193-L278) and [conformance test](https://github.com/flyingrobots/jim/blob/c03f1edf/native/jedit-echo-host/tests/replace_range_edit_schedule.rs) compare canonical input bytes or lengths and hashes. The retained corpus has 67 ordinary vectors and four shapes each for deep and cap cases. This checkpoint inspected those sources and vectors without rerunning Jim.

The [authored operation](https://github.com/flyingrobots/jim/blob/c03f1edf/edict/replace-range/rope/src/ReplaceRange.edict#L40-L82) reads the buffer, canonical Head relation and anchor. It refuses a stale basis and unknown schedule version. The [plan](https://github.com/flyingrobots/jim/blob/c03f1edf/edict/replace-range/rope/src/Plan.edict#L145-L166) binds the root to the Head. [Closure](https://github.com/flyingrobots/jim/blob/c03f1edf/edict/replace-range/rope/src/Closure.edict#L19-L36) recomputes content identities and checks child slots, occurrence rows, coverage and balance. It never traverses the supplied tree in the graph. A needed omitted row fails. An unusable differing-byte witness leaves the bounded comparison responsible for equality. [Negative cases](https://github.com/flyingrobots/jim/blob/c03f1edf/edict/replace-range/tests/schedule-negative-cases.mjs) include a false child, wrong row and dropped range.

Jim uses exact input keys for direct reads and conservative class reservations for computed writes. The [lawpack](https://github.com/flyingrobots/jim/blob/c03f1edf/edict/replace-range/rope/edict.lawpack.json#L428-L616) names the range types. Its [row runner](https://github.com/flyingrobots/jim/blob/c03f1edf/edict/replace-range/README.md#L234-L243) supplies aperture directly. The native Rust compatibility path instead collects reads and pending writes in [PlanContext](https://github.com/flyingrobots/jim/blob/c03f1edf/native/jedit-echo-host/src/rope.rs#L87-L95) and [checks the canonical basis](https://github.com/flyingrobots/jim/blob/c03f1edf/native/jedit-echo-host/src/rope/replace.rs#L133-L140). Keep the prototype separate from production acceptance.

## Compiler differential

Use the same offline Ambyte binary, provider, application manifest and vendor tree as the verified link. In two empty application roots copy those inputs and the [retained source](https://github.com/flyingrobots/echo/blob/139823a1/crates/warp-core/tests/fixtures/edict-effect-link-keys/source/FollowLink.edict) as `src/Program.edict`. Insert `require target == input.fromId else fx.SourceMissing;` immediately before the write in both. The existing failure arm serves only to test compilation. In the second variant change only the write operand from `fromId: input.fromId` to `fromId: target`. Send the following one-line request to the compiler in each root.

```json
{"schema":"edict.compiler.settings/v1","type":"compilerSettings","operation":"build","application":"edict.application.json"}
```

| Write operand | Exit | Result |
| --- | ---: | --- |
| Prepared input | 0 | Package and verification report emitted. Bound 2,979 tariff units against 2,674 for the original link. |
| Graph-derived target | 2 | TargetLoweringFailed, InvalidBound. The fromId path does not trace to invocation input. |

*Table 1. The equality check is identical. It does not change the origin of a key.*

Compared the encoded effectKeys and key declaration bytes across the successful packages. Both match SHA-256 `af790ce783381e226f0aa8e30e9b34e1813b1a8039864facfb752f45ec42dcd1`. The prepared package SHA-256 is `35699484ec4bc634c2ba1320a71574c5b6d6ec4a3d946e51206d182bbad30257`. The 305-unit difference is specific to this probe. Neither variant executed. A compiler pass cannot show the guard rejects dishonest input at runtime.

## Proposed checked inputs

Bind every invocation to a version, authorized domain, exact parent, policy and schema digests, reviewed package, principal, submission, request digest and operation grant. Use existing authority checks. Require permission to discover each fact before reading it. Derive logical IDs with separate type and version domains and canonical length-delimited operands. Verify each physical key against that derivation or an independently anchored binding. Public IDs remain subject to the original scalar limits. Never accept a preparer's digest of its own rows as an anchor.

### assertReview

Public inputs are revision, attempt and passed. Derive the atom from the scoped tuple, the occurrence from actor and submission, and the anchors edge from both endpoints. Include the authorized revision and attempt keys, derived IDs and submission binding in the prepared input. Verify `claims.assert`, the current attempt and the exact request independently.

Reserve the revision and attempt records, occurrence and its submission binding, atom, anchor edge and complete anchors range. Include node and attachment slots, endpoint reads and missing slots. A fresh occurrence requires a proven absent occurrence and no prior anchor. A missing source differs from an existing source with an empty range. Require a creation guard and independently established no-orphan invariant for absent sources, or refuse. An exact retry must agree on all bindings. A changed retry refuses. Atom reuse requires equal content. Atomically ensure the atom, create the occurrence with its binding and install its single anchor, including the range write. Never create an authenticated observation through assertion.

### attachReceipt

Public inputs are claim and source. Resolve the assertion occurrence and its single anchor. Derive the observation from the scoped authenticated source identity, independent of the assertion. Bind the source reference to immutable receipt digest, issuer, trust root, epoch, revision, attempt and authenticated verdict. Derive its reported atom and reports edge. Prepare both polarity keys, the pair key for observation and occurrence, current order heads, expected slot and relationship IDs. The authorized sequencing decision must specify the next eligible append. Arrival order supplies no precedence.

Verify `claims.attach`, the parent and every source binding independently. Read the occurrence, anchor, asserted and reported atoms, issuer and receipt evidence, observation, report slot and complete report relation, pair membership across both polarities, both order heads and candidate position. Reserve exact node, atom, edge, endpoint and range dependencies, including empty slots, opposite polarity and any missing observation. Validate the revision and attempt before deriving polarity from the two verdicts. An identical pair returns its existing position. Reject a conflict or a seventeenth entry.

In one action ensure the observation, reported atom and reports edge as needed. Append only the derived native relationship. Bind its explicit ordinal to its edge ID in a protected typed record. Update membership, the selected order head and affected edge ranges together. Recheck the old head and basis at settlement. Every failure leaves zero domain writes. These supporting records require review against the structural freeze and physical write limits. The example EdgeWrite has no ordinal field.

## Is a 33-edge scan necessary?

Two histories can have identical supplied rows and different unseen contradictory links. The current observation ID commits to its source, while Jim's Head commits to its children. A source identity alone cannot rule out omitted links.

With ordinary adjacency as the only authority, require complete evidence of both ranges and the report. Echo's [range reader](https://github.com/flyingrobots/echo/blob/139823a1/crates/warp-core/src/edict_effects/graph_reads.rs#L38-L69) charges the source bucket before filtering. Thirty-three is a possible full bucket, including a duplicate or refusal case. A successful new append can start with at most 32 of these edges. Other edge types also count. Keep the link example’s eight-edge scan ceiling unchanged and refuse incomplete evidence.

A narrower proof is conditional. Start with verified empty lists. Permit only atomic reviewed appends. Maintain one protected membership record per pair across both polarities, a unique position per list and ordinal, and an authenticated head binding the ordered prefix and length. For the fast path, a verified membership lookup replaces enumeration of the two polarity lists. The reports relation also needs a certified unique slot if reading it would scan the same bucket. Each append checks the previous head, absence of the pair and next position, and advances by one. Induction preserves continuity and uniqueness only if every possible writer maintains the same invariant. A missing intermediate slot invalidates that premise. Require independently verified continuity and agreement with native edges at the same frontier, or hold. A count or an unauthenticated index cannot prove either. No existing Claims commitment establishes that premise. The narrow path remains a hypothesis.

## Cost and decision

Charge discovery and verification independently within the existing per-operation limits. Reserve both before discovery. No retry, signature work, membership proof or fallback scan is free. The following proposed caps divide the existing envelope and are unmeasured.

| Operation and phase | Steps | Reads | Read bytes | Allocated bytes |
| --- | ---: | ---: | ---: | ---: |
| Assert preparation | 4,096 | 4 | 2,048 | 16,384 |
| Assert verification and action | 12,288 | 8 | 6,144 | 49,152 |
| Attach preparation | 8,192 | 16 | 4,096 | 16,384 |
| Attach verification and action | 24,576 | 48 | 12,288 | 49,152 |

*Table 2. Preparation is read-only. Count physical accesses and allocation, including rejected paths.*

Allow at most 1,024 bytes each for prepared input and result. Reserve all writes for execution, at most 8 writes and 4,096 bytes for assertion or 12 writes and 8,192 bytes for attachment. Require separately metered discovery and a compiler bound under the applicable semantic tariff. Steps and tariff units have no assumed conversion. Neither Claims bound is established. Refuse absent authority, unsupported identity calculations, unselectable keys, scan overflow or insufficient budget. A conservative write prefix cannot grant precise reads.

The [negative and control fixtures](mapping-cases.json) supplement the [existing denials](expectations.json). They are independent expectations for a later gate. The next owner decision concerns representation and validation scope. Require proof of protected membership and order, including first attachment when the observation is absent, or retain complete-range refusal. No increase in limits, new primitive, automatic retry or Claims generation is assumed.
