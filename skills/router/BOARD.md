# Board

**Contents:** [Stages](#stages) · [Labels drive the status, until the work starts](#labels-drive-the-status-until-the-work-starts) · [Rules](#rules) · [When the user asks](#when-the-user-asks) · [Checking the board](#checking-the-board) · [GitHub Projects commands](#github-projects-commands)

How the `ep-*` skills keep a project board, where the **Tracker** setting (`/ep` `## Settings`) names one. Without a board, every rule here is skipped: the labels, the branches and the PRs carry the state. The project's own rules add to these and win where they differ.

## Stages

The skills name a board's statuses by **stage**. The **Tracker** setting maps each stage to the board's own status name.

| Stage | Meaning | Who writes it |
| --- | --- | --- |
| **Ideas** | A draft idea, not wanted yet; never a real issue | A skill, on a draft it creates |
| **Triage** | Not evaluated, or waiting on the reporter or on a decision | The board's automation on add, then projected from the labels |
| **Backlog** | Prioritised, not started | Projected from the labels |
| **Ready** | Fully specified | Projected from the labels |
| **Queued** | Wanted now: a worker may claim it. Only where the **Ready signal** is this board column (`/ep-orchestrate`) | **The user**, by hand. A skill only returns a story there (see Rules) |
| **Building** | Being built, validated and self-reviewed on a branch | `/ep-implement` § 1, or the `/ep-orchestrate` claim |
| **Review** | PR open, awaiting CI and review | `/ep-to-pr` § 5, and the board's automation where it watches linked PRs |
| **Shipping** | Merged; deploy running, awaiting its receipt | `/ep-ship` § 1 |
| **Parked** | Optional. A worker stopped on a question; its branch or PR holds the work | `/ep-orchestrate`, at the park |
| **Done** | Closed | The board's automation on close |

A board without some of these stages skips them, and the skills write nothing for a stage it lacks. Without **Parked**, a parked story keeps the stage it had, and its question label and comment are what mark it.

## Labels drive the status, until the work starts

Up to **Ready**, the status is a **projection** of the labels, not a second source of truth: set it in the same pass you set the labels, or the two drift and the board stops being worth reading. From **Queued** — or, without that stage, from the claim — the labels stop driving it and the board **is** the state.

Up to **Ready**, read this table top-down and take the **first** row that matches; the rows overlap in practice, so order is the rule. Labels are named by role (the **Labels** setting).

| Labels on the issue | Stage |
| --- | --- |
| The triage label, or an axis still unset | Triage |
| The info label | Triage — looked at, but waiting on the reporter |
| The discovery label | Triage — looked at, but waiting on a decision |
| A ready label | Ready |
| Every axis set | Backlog |

The triage label outranks a priority deliberately. The two co-occur on real issues: a priority applied at filing time is a guess, and the triage label says a maintainer has still not evaluated the issue. Whoever triages drops it, and only then does the backlog row take effect.

**Queued is intent; a ready label is a property.** A ready label says the story is specified well enough to build. Queued says the user wants it started now. Keeping them apart is what lets a story be honestly ready and still not be started.

## Rules

- **Never add an issue to the board by hand where an automation adds it.** Your job is only the status of an item that is already there.
- **When creating an issue, leave the status alone.** The automation adds the item asynchronously, so anything set in the same breath as the create races it and silently does nothing. Get the labels right instead; the board catches up on its own.
- **When filing an idea, create a draft on the board, never an issue.** A draft is the one item you add by hand, because no automation can. An add automation may still write Triage on it, asynchronously, so the script sets Ideas and re-reads until it holds.
- **When labels move an issue along**, set the new stage in the same pass. By then the item exists.
- **Only the user queues a story.** No skill puts an issue in Queued that the user did not put there. A user's explicit yes to a skill's offer — `/ep-triage` offers it on a ready story — is the user queuing it. An agent that queues its own work has removed the control the gate exists to give. A skill writes Queued in two cases only, the Ready signal writes `/ep-orchestrate` [Guardrails](../orchestrate/SKILL.md#guardrails) lists: the **return** of a story the user queued, whose claim produced no branch and no PR, once its worker is gone ([`COORDINATOR.md` § 1](../orchestrate/COORDINATOR.md#1-reconcile-what-is-in-flight)) — the user wanted it started, and a worker that died does not cancel that — and a story filed under **As you recommend**, which is the user's mark.
- **A claim is a comment, not a status.** A status records no owner, and two workers can both write Building and both read it back. The lock is the claim comment of `/ep-implement`'s [`CLAIM.md`](../implement/CLAIM.md#2-claim-the-story), posted and read back before the branch is cut; Building is written once that claim is won, and only shows it.
- **Review when the PR opens**, not after CI goes green: Review covers "PR open, awaiting CI and review", so an amber build belongs there too. The write may agree with an automation that already made it; it costs one call and covers a PR opened without a link.
- **Shipping immediately *before* the merge**, not after. The merge closes the issue, and a close automation then writes Done; a later Shipping write would land on top of Done and stick, because that trigger is spent. Writing first costs nothing and cannot collide.
- **Never set Done by hand**, except when reconciling: moving an issue you have just read as **closed** confirms rather than asserts, and a card closed before the board's automation existed, or written over afterwards, has no other way back to Done. Setting Done on anything else only masks whether the issue actually closed.
- **Done means closed, not shipped.** A close automation fires on any close, including *not planned*. The merged PR is what says the work landed.
- **Never hardcode the project, field or option ids.** They are regenerated whenever the board is recreated, so resolve them every time.

## When the user asks

| The user says | It means |
| --- | --- |
| "the board" | The board the **Tracker** setting names |
| "save it as an idea", "add it to the board as an idea", "a draft issue" | A draft in Ideas, with [`board.sh idea`](#github-projects-commands). Never a real issue |
| "check the board", "update the statuses" | [Checking the board](#checking-the-board), with every card you moved named in the reply |

## Checking the board

Read every card and move each one whose stage no longer matches what exists. Take the first rule that applies:

1. **The issue is closed**: Done.
2. **Building, Review, Shipping or Parked**: the in-flight table in `/ep-orchestrate`'s [`COORDINATOR.md` § 1](../orchestrate/COORDINATOR.md#1-reconcile-what-is-in-flight) — a branch, a PR, a merge.
3. **Triage, Backlog or Ready**: the label table above.
4. **Queued, or a draft in Ideas**: leave it. Both are the user's own moves.

Name every card you moved, from which stage to which, and why. A card moved in silence is a card the user can no longer trust.

## GitHub Projects commands

For a GitHub Project linked to the repository, with a single-select `Status` field, run [`scripts/board.sh`](./scripts/board.sh), beside this file, from the checkout:

```sh
BOARD=<number> bash <this skill>/scripts/board.sh status <issue> "<status>"        # move a card
BOARD=<number> bash <this skill>/scripts/board.sh idea "<title>" "<body>" "<ideas>" # save a draft
bash <this skill>/scripts/board.sh show <issue>                                    # the issue's state, and its status on each board
```

- **`BOARD`** is the project number the **Tracker** setting names. Without one, the script takes the one open board linked to the repository, and fails when several are: write to no board then, and say the **Tracker** setting should name one.
- **The status** is the board's own name for the stage, from the **Tracker** setting.
- **"not on the board yet"** means the automation has not added the issue. Leave it, and do not add it yourself.

Writing to a project needs a token carrying the `project` scope; the repo scope alone is not enough, and the default `GITHUB_TOKEN` cannot write an organisation's projects at all. Locally: `gh auth refresh -s project,read:project`.
