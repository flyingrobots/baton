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

Use the arrow keys or `j` and `k` to select a task. Click a tab or use keys `1` through `7`
to switch views. Press Enter to open Evidence and Escape to return. Scroll
with a wheel or trackpad, or press Page Up and Page Down. The arrows
beside the visible row range show where more content is available.
Press `?` for help, F2 for session display settings or
Shift+N for notifications. Replay keys take precedence over generic
frame shortcuts. Escape dismisses the current overlay or closes
details. Press `q` to exit. Use `bun run preview --human` for a
single plain snapshot.

## Watch the swarm

`bun run live` follows the Parley-vous history stream and shows one view
of the agents at work. It reads JSON Lines only. It never acks an item,
writes to GitHub or dispatches work.

```sh
bun run live                                          # this host's history
ssh mac-desk-lan crowd-control watch | bun run live   # add another host
bun run live --follow "ssh mac-desk-lan crowd-control watch"
bun run live --human                                  # one plain snapshot
```

The history directory is `$PARLEY_VOUS_HISTORY`, or
`~/.local/state/parley-vous/history`. The view reads the last two daily
segments, then follows new lines. Piped input and each `--follow` command
are further streams. A line seen twice, identified by its `run` and `seq`,
counts once.

The view has four parts:

- Hosts. Capacity state, memory in use with a short trend, load per core,
  swap, the fullest disk and the Docker VM.
- Agents. Label, host, task, phase, pull request, head and the time since
  the agent was last seen. STALE means crowd-control reported the agent
  silent. `quiet` means no report for 15 minutes.
- Attention. Unacknowledged items in id order (`<run>:<seq>`), with age.
  OVERDUE means crowd-control escalated the item. `overdue by age` means
  it has waited 20 minutes. Press `j` and `k` to select an item. The view
  prints its `crowd-control ack` command for you to run.
- Events. Raw lines, newest first. A line that is not JSON stays visible.

The header shows the age of the last line received and of the newest
event. Lines already on disk at start show as BACKFILL. LIVE means a line
arrived in the last 90 seconds. With no new lines, the view becomes QUIET,
or ENDED when every stream has closed. A redraw never resets an age.

Clock times print in UTC with a `Z` suffix by default. Press `z` to
switch every clock time (the newest event, deferred items and the event
tail) to this host's time zone and back. The header shows `TZ UTC` or
`TZ local (PST)`, with the zone's abbreviation at the current instant.
`--tz local` starts in local time, also for `--human` snapshots. Ages
such as `5m` do not change with the zone.

A snapshot reads piped input and each `--follow` command until it ends.
With piped input the keyboard is unavailable, so the first item stays
selected. Use `--follow` to keep the keys.

## Read the evidence

The [operator specification](docs/README.md) defines the seven views.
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

## Inspect a revision

The card opens with the original `git log` entry, including the full hash,
author, date with UTC offset, message and trailers. The replay stores these
entries offline and wraps long lines to fit the terminal.

Select task 4 with ↓ twice. Use ← and → to inspect the original or
corrected contract without changing the replay clock. Enter opens the
evidence. Moving between tasks follows the selection. Rewinding drops
an unavailable selection. The stepper always describes the task at the
current frame. The inspector marks evidence for the selected commit
with a chevron. The interactive card shows the commit URL and available
source URLs for the selected revision. Press `6` to see the evidence view.

The [correction](https://github.com/flyingrobots/hexagon/pull/31#issuecomment-7709593139)
became observable at 04:40. The rate limit appeared at 04:48, the
[review receipt](https://github.com/flyingrobots/hexagon/pull/31#issuecomment-7709632445)
at 06:06 and the updated Codex result at 06:30. These are offsets from
the replay start. A recorded verdict describes a historical review.
Baton makes no merge decision. Percentages use the rounded counts
captured for this replay and include cached input.

## Read the token flow

Press `7` at the final snapshot. The Sankey diagram divides the observed
total into writers and pooled reviews. Band thickness represents the share
of the total. The labels give the rounded counts. Only the writer records
identify individual tasks. Other usage remains unknown.
