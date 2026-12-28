# The coordinator

**Contents:** [1. Reconcile what is in flight](#1-reconcile-what-is-in-flight) · [2. Pre-flight the queue](#2-pre-flight-the-queue) · [3. Find the free stories](#3-find-the-free-stories) · [4. Deliver, per Orchestration](#4-deliver-per-orchestration) · [5. Print the table](#5-print-the-table) · [6. Relay what the user said](#6-relay-what-the-user-said) · [7. End the beat](#7-end-the-beat) · [Guardrails](#guardrails)

The role `/ep-orchestrate` plays with no story, or with two or more. A worker on one story does not need this file. The settings are read already ([`SKILL.md`](./SKILL.md)).

One invocation is one **beat**. Under **In sequence**, the beat lasts until the queue runs dry. Under either parallel option, the beat starts what it may, prints the table and ends, and the cadence is yours:

```
/loop 10m /ep-orchestrate
```

A beat carries nothing between beats. Every beat re-derives its picture from the tracker, the branches and the open PRs, so ten beats or one, a crash between them or a week, the answer is the same.

## 1. Reconcile what is in flight

A story is **in flight** from its claim to its deploy, in one of three stages: **building** (claimed, no PR), **review** (PR open) and **shipping** (merged, deploy unfinished). Where the project keeps a board, each stage is a status on it, and the status is a **claim to be checked**: a worker that died mid-story leaves a card reading building forever, and a stale card reads as work in progress.

In flight is every story at a building, review or shipping stage where the project keeps a board. Without one — or to catch what a board missed — it is every open issue a claim comment holds ([`CLAIM.md` § 2](../implement/CLAIM.md#2-claim-the-story)) or a claim assigned, with a branch linked to it, or with an open PR that closes it, plus every open issue whose comments carry the `**A worker needs a decision**` line: on GitHub, `gh search issues --repo <owner>/<repo> --state open --match comments '"A worker needs a decision"'`.

For every in-flight story, take the first row that matches:

| What exists | Reading |
| --- | --- |
| **The issue is closed** | It is finished, whatever the board says. Move it to done. Once its worker is gone, catch up the thread it leaves (below the table). |
| An unanswered `**A worker needs a decision**` comment, on the issue or its PR — [§ 6](#6-relay-what-the-user-said) says what answers one | Parked. Resume nothing; list it under Parked. Where the board has a Parked stage, the card reads Parked. |
| A merged PR, the deploy unfinished | Shipping. Once its worker is gone, catch up the thread it leaves (below the table) |
| An open PR | Review |
| A pushed branch linked to the issue (on GitHub, `gh issue develop --list <n>`), no PR | Building. Once its worker is gone, the next worker resumes it ([Park, do not wait](./SKILL.md#park-do-not-wait)) |
| No branch and no PR, its worker not gone | Building — the worker is still setting up. Leave it |
| No branch and no PR, its worker gone | Nothing was built. Release the claim ([`CLAIM.md` § 2](../implement/CLAIM.md#2-claim-the-story)), and return it to the queue: restore the Ready signal the claim took off, where it took one. A story named on the run only loses its claim. That return is one of the two Ready signal writes a skill makes ([Guardrails](./SKILL.md#guardrails)). |

A worker is **gone** when it released its claim, as a park does, when the thread this coordinator started for it has ended, or, where no thread is visible, when its claim comment is more than an hour old and nothing it wrote since — a commit on the story's branch, a comment — is newer than an hour. A missing branch alone proves nothing: a worker spends its first minutes setting up its checkout and reading the story, with neither a branch nor a PR to show.

**Catch up the thread a story leaves.** A thread this coordinator started, for a story at one of those two rows, that is still open — or whose checkout still stands — is a worker that stopped before its clean slate: it died, or `/ep-ship` stopped on a condition, or the user merged a PR left ready for them under **Who merges** at **Me**. A thread waiting on the user's answer to its **Your turn** items (§ 5) is not one: leave it to the answer. Send the others `/ep-catch-up` with the harness's thread tool and say you did: it confirms the deploy, cleans up and settles the thread, or posts what still holds it. Under **In sequence**, there is no thread to send it to: run `/ep-ship` § 2 and § 3 on that PR yourself, before the next story. A thread you did not start is the user's: name it in the report.

The closed row moves a card to done by hand: the reconciling write `/ep`'s [`BOARD.md`](../router/BOARD.md) `## Rules` allows.

Say what you changed and why. A card you silently moved is a card the user cannot trust.

Done when every in-flight story matches something that actually exists, and every correction is named.

## 2. Pre-flight the queue

The queue is the stories named on the run, or else every story the **Ready signal** marks. Under **None** with no story named, there is no queue: say so, and stop. Read each **once, before anything starts**, and ask everything it needs in one round — each question as a comment on its issue that opens with the `**A worker needs a decision**` line, so § 6 sees the reply, and listed in the report. A question asked here is answered while workers run; the same question found mid-build parks a story and costs a day.

Check each against two things:

- **The Ready bar** in [`STORIES.md`](../to-story/STORIES.md) `## Ready`. A story marked to start without a ready label is the common case, not an error: the signal is intent, and the bar is a property.
- **The irreversible steps** in [What earns a go/no-go](./SKILL.md#what-earns-a-gono-go). A destructive migration step, a production write, a credential rotation and a one-way third-party call are all readable from a story's text.

**Sort, never block.** A story carrying a question stays in the queue, shows under **Parked** until the answer comes, and is not claimed; the rest are free to claim. One vague story must not stall three good ones.

What this cannot catch is what the code turns out to look like. Say that rather than implying the queue is now safe.

Done when every queued story is either free to claim or named with the question it needs answered.

## 3. Find the free stories

Take the queue in priority order — the priority axis where the **Labels** setting defines one, the board's order otherwise — and hold back each story a signal below names:

| Signal | Reading |
| --- | --- |
| An open blocking edge ([`SPLITTING.md`](../to-story/SPLITTING.md)) | Not free. The blocker ships first. |
| Someone other than this run's own claim is assigned | Somebody holds it. Not free. |
| Its scope matches a story in flight | Assume the same files. Not free. |
| A scope that every other part depends on — a shared layer, root files — while anything at all is in flight | It fans out to every gate. Not free. |

A blocking edge is a hard order you cannot overrule; a scope collision is a heuristic you can. Name which held each story.

Done when every queued story is free, or named with the signal that held it.

## 4. Deliver, per Orchestration

- **In sequence, in this thread** — before the first claim, run the worker's [checkout check](../implement/CLAIM.md#1-check-the-checkout) on this checkout: a dirty checkout stops the beat before a claim, not after. Then take the first free story, run the [worker](./SKILL.md#the-worker) on it here, then come back to step 3. Stop when nothing is free. A story that ends with items under `/ep-ship`'s **Your turn** does not stop the run: its worker posts them on the merged PR ([`/ep-ship` § 3](../ship/SKILL.md#3-back-to-a-clean-slate)), the checkout switches back, and the items go to the run's report. The run stops on them only where the user told it to.
- **Parallel threads it starts** — count the stories in flight. For each free story, up to the setting's most workers at once: [claim it](../implement/CLAIM.md#2-claim-the-story) in the name of the thread it is about to start, then start that thread with the harness's thread tool, running `/ep-orchestrate <issue>` in a checkout of the kind the **Checkout** setting gives a new story. Name each thread after its story, so the user can find it. The brief carries the **Found in passing** and **Who merges** choices the run's prompt made, where it made them (`/ep` `## Settings`, `/ep-babysit` `## Settings`). The brief adds no cleanup of its own: the thread's end — its checkout removed, the thread settled — is [`/ep-ship` § 3](../ship/SKILL.md#3-back-to-a-clean-slate)'s, on an empty **Your turn** only.
- **Parallel, started by you** — start nothing. Name each free story beside a free checkout of a kind the **Checkout** setting lists, so the user can run `/ep-orchestrate <issue>` there.

Under **Parallel threads it starts**, a harness without a thread tool falls back to **Parallel, started by you** for this beat, and says so.

Done when every free story is delivered, started, or named for the user — up to the width the setting allows.

## 5. Print the table

One row per story in flight, then the tails. The table **is** the beat's report — there is no prose summary above it. Under **In sequence**, the run ends in § 7's report, with this table as its details.

```
Issue     Story                                  Stage     For   PR    Waiting on
SHOP-184  billing/invoices: retire the PDF export Building  22m   —     —
SHOP-191  accounts/profile: warm the account     Review    6m    #203  CI: accounts gate
SHOP-177  shared/platform: port registry         Shipping  3m    #198  deploy run 4471

Queued (3):  SHOP-205 · SHOP-206 (held — blocked by SHOP-205) · SHOP-211 (held — collides with SHOP-205, shared scope)
Parked (1):  SHOP-199 — worker question, unanswered 40m
Your turn (1): SHOP-170 — 2 items on #196, thread SHOP-170
Not ready (1): SHOP-188 — fails the Ready bar: acceptance criteria name no test level
```

Every column comes from the tracker and `git`, with issues named by the **Tracker** setting's prefix. The table is fixed-width and already carries the title, so it skips the bold title a first mention would otherwise get.

- **For** — time in the current stage, from the branch's last commit and the PR's last update. This is the column that exposes a stuck worker, so it earns its place over anything prettier.
- **Waiting on** — the concrete blocker: a named failing check, an unresolved review thread, a deploy run id. `—` means nothing is blocking and the worker is simply working.
- **Queued** — in claim order, and every held story names its cause.
- **Parked** and **Not ready** — the stories waiting on you, and why.
- **Your turn** — each merged story whose worker left items ([`/ep-ship` § 3](../ship/SKILL.md#3-back-to-a-clean-slate)): its last `**A worker left this for you**` comment on the PR has no `**A worker settled what it left**` after it. On GitHub, `gh search prs --repo <owner>/<repo> --merged --match comments '"A worker left this for you"'`. Name the PR, the count of items, and where the worker waits — or, under **In sequence**, that the coordinator acts on the answer.
- **Ready, not queued** — when the queue is empty, the stories at the Ready stage, so you can see what you could queue next.

Recompute the ordering every beat. Stories join the queue while workers run, so an order computed once is wrong by the next beat.

Done when every in-flight story has a row whose stage, age and blocker match the PR, and every queued story is either claimable or carries its hold.

## 6. Relay what the user said

Steering is a **comment**. It survives a crashed session, it works from every tool, and it lands where the decision belongs.

Each beat, read new comments on the in-flight issues and their PRs, and on each PR under **Your turn** (§ 5). A comment that changes what a worker should do gets relayed to the worker holding that story, or waiting on it. A question counts as answered once a later comment answers it: written by a person with write access to the repository (on GitHub, `gh api repos/<owner>/<repo>/collaborators/<login>/permission`) — not a bot account, such as a review bot on the PR, and not one an agent wrote — a worker's, or a note from [`/ep-triage`](../triage/SKILL.md), each of which opens with a bold marker line — and taking a position on the question it follows. A comment that does not — a review, a thank-you, a note about something else — is relayed where it changes the work, and the story stays parked. An answer moves that story on: drop the label the question added, where it added one, move a Parked card to the stage its branch or PR reads in § 1, and say so in the report. The next free worker resumes it from there.

Under **In sequence**, no worker waits on a PR under **Your turn**: act on its answer yourself, before the next story, and post `**A worker settled what it left**` on the PR once every item there is acted on.

Where a worker is reachable through the harness — a thread this coordinator started — relay immediately and say you did. Where it is not, the comment stands on the issue and the worker picks it up at its next stage boundary. Say that too, because the difference is whether your instruction lands in seconds or in twenty minutes.

Done when every new comment on an in-flight story is relayed, answered or explicitly noted as needing nothing.

## 7. End the beat

Under either parallel option, print the loop line and stop: a beat that keeps running is a beat whose table is already out of date. Under **In sequence**, end with `/ep-ship`'s report shape for the run as a whole, the table in its details and every item a story left in its **Your turn**.

Stop when the queue has nothing free, and say which: empty, everything blocked, or everything colliding with work in flight. **Do not idle waiting for a story.** You are a session the user started; ending cleanly costs them nothing, and a spinning coordinator costs them a checkout.

## Guardrails

- **An empty tail has to mean empty.** `Parked (0)` says every story is moving. A reader who cannot tell an empty list from a forgotten one has to go and check for themselves.
- **Report what you cannot see.** A beat that could not reach something — a deploy run, a check, a thread — says so on the row rather than printing a `—` that reads like "nothing wrong".
