# Baton

Replay the delivery of three HEXAGON contracts in a terminal. A green bar
counts confirmed merges. The selected task shows its own checkpoints.
This preview cannot dispatch workers, approve a change or write to GitHub.

## Try the preview

Install Bun 1.4.5 and run the following commands from the repository root.
The first command downloads dependencies. The preview works offline.

```sh
bun install --frozen-lockfile
bun run preview
```

Use at least 38 columns and 11 rows. Start with the completed operation. Press `w` to rewind to a CI wait.
Use `[` and `]` to move between snapshots or `f` to return to the finish.
Press `m` for missing evidence or `d` for a pending decision. Both are
simulations. No key accepts a decision.

Use the arrow keys or `j` and `k` to select a task. Keys `1` through `6`
switch views. Press Enter on Overview for details. Page Up and Page Down
scroll the body. Press `q` to exit. Use `bun run preview --human` for a
single plain snapshot.

## Read the evidence

The [operator specification](docs/README.md) defines the six views.
The replay starts on 14 December 2026 at 18:23:38 UTC. GitHub supplied
drafts, commit timestamps, documentation checks, review receipts and
merges. Pilot records supplied scheduler events and approximate token
counts, including cached input. Reviewer usage is pooled across tasks.
The supervisor survived the scheduler restart and handled delivery.

Waiting means the next checkpoint lacks confirmation at that snapshot.
Worker activity is unknown. Blank spans between marks have no displayed interval evidence.
The draft bar measures elapsed time to the first contract commit. Only
the amber segments represent measured CI intervals. Review dots show
receipt times. Neither elapsed time nor a receipt measures worker effort. Close events may share a column. Evidence lists individual times.

## Verify changes

Run `bun run check` and `bun test`. See the [roadmap](https://github.com/flyingrobots/baton/issues/21)
for the later delivery and recovery work. Baton uses the [Apache 2.0 license](LICENSE).
