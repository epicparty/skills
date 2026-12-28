# Check the checkout, claim the story

What one agent does before it builds a story, by hand or as a worker of [`/ep-orchestrate`](../orchestrate/SKILL.md): both steps, before the branch is cut.

## 1. Check the checkout

`git status --porcelain` empty, no merge or rebase in progress, and at `origin/<default>` — on the default branch, or on a fresh branch with no commits past it, as some checkout kinds start — the local default branch where the repo has no remote. To resume a parked story, check out the story's pushed branch instead (`git fetch origin <branch> && git switch <branch>`), clean all the same. A dirty checkout is **somebody's work** — stop, name the files, and change nothing (`/ep` `## Working rules`).

Then, where the **Checkout** setting is set, find this checkout's kind there and confirm its setup has run. A checkout whose kind lists a setup step that has not run is setup you own: run it, or — when it needs the user — stop and say which checkout needs what. Never reach into a sibling checkout, and never create one.

Done when the checkout is clean, on the default branch or the resumed story's branch, and set up for its kind — or you have stopped and named what is wrong with it.

## 2. Claim the story

A claim is a **claim comment** on the issue, and the earliest one wins. Workers often share one tracker login, so neither an assignee nor a board status can say which worker holds a story; a comment carries its worker's id, and the tracker keeps comments in order.

1. **Post the claim**: one comment opening with the line `**A worker claimed this story**`, then `Worker: <id>` — the name of the thread a coordinator started for this worker, or else this checkout, `<host>:<path>` (`echo "$(hostname):$(git rev-parse --show-toplevel)"`).
2. **Read it back**: the issue's comments, oldest first. The holder is the worker named in the first claim comment after the latest `**A worker released this story**` comment. Yours: you hold the story. Another's: you lost the race. Post nothing more, say which story you lost, and stop.
3. **Show it**: assign yourself, then per the **Ready signal** — **A board column**: move the story to the Building stage (`/ep`'s [`BOARD.md`](../router/BOARD.md)); **A label**: remove the label; **Named on the run**, or no signal set: move it to Building where the project keeps a board.

The claim comment is the only thing stopping two workers building one story, so it happens before the branch, not after.

**Releasing** a claim — at a park (`/ep-orchestrate` [Escalation](../orchestrate/SKILL.md#escalation)), or when the coordinator returns a gone worker's story — is one comment opening with `**A worker released this story**`, naming the worker and why, then removing the assignee.

Done when you hold the claim, or have stopped and said why.
