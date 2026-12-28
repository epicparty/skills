---
name: implement
description: Builds one story on one branch — test-first, validated, reviewed, committed. Use when an issue is ready to build.
metadata:
  pack: epicparty/skills
  version: 0.9.0
---

# Implement

One story in, one committed branch out. `/ep-implement` starts from a fresh context and the issue, and ends where [`/ep-ship`](../ship/SKILL.md) picks up.

The story is the spec. Where it and your judgement disagree, the story wins until the user says otherwise — raise the disagreement, and never silently build the other thing.

## 1. Load the story

Fetch the issue **and its comments** — the comments often carry decisions the body never got. The tracker is the **Tracker** setting when the settings home has one, or GitHub when `gh repo view` finds the repo. Where the work arrived with no issue, say so and build from what the conversation settled.

Then follow [`CLAIM.md`](./CLAIM.md) **before** cutting the branch: check this checkout and, with an issue, claim the story. A worker of `/ep-orchestrate` has done both already. A checkout that fails the check, or a lost race, stops you here.

Run directly, the user's request is the go-ahead: claim the story from whatever stage it is in. Hold it to the Ready bar ([`STORIES.md`](../to-story/STORIES.md) `## Ready`) all the same — a gap is an **open question** you raise before building, not a reason to stop.

Done when you can state the outcome, the seams, and the test level the story named.

## 2. Cut the branch

Name it per `/ep`'s [`GIT.md`](../router/GIT.md) `## Naming an issue, a PR and a branch`. The type follows the issue's type label where the **Labels** setting defines a type axis and the label names a Conventional Commit type — `fix`, `refactor`, `chore` — and the change otherwise: a label such as `feature` or `improvement` is `feat` when the change adds behaviour, `fix` when it repairs it. Where the change contradicts the label — a defect fix labelled a chore — the change decides, and the hand-off names the mismatch. The scope follows the issue's title — from the **Scopes** vocabulary where the project has one.

Branch off the default branch unless the user asked to stack this on another. With an issue, link the branch to it: on GitHub, create it with `gh issue develop <n> --name <branch> --base <default> --checkout`; on another tracker, comment its name on the issue. The link is how `/ep-orchestrate` finds a branch before its PR exists. Without an issue, create it with `git switch -c <branch> origin/<default>`.

**Resuming a parked story**, the branch exists: stay on it, read its commits, and continue at the step its park comment records (`/ep-orchestrate` [Park, do not wait](../orchestrate/SKILL.md#park-do-not-wait)) — or, with no record, at the first step whose Done-when the branch does not meet yet.

Done when you are on a fresh branch named to the standard, cut from an up-to-date base — or back on a resumed story's branch.

## 3. Route the standards

Before editing, read what governs the code you are about to touch:

- The project's agent files — `AGENTS.md` or `CLAUDE.md` — from the root to the nearest one to each path.
- Every standard and skill they route those paths to.
- The glossary and the ADRs for the area, per `/ep`'s [`DECISIONS.md`](../router/DECISIONS.md), so the code speaks the domain's words. Where the story uses a word the glossary avoids, the code takes the glossary's term and the hand-off names the mismatch.

Then read the neighbouring implementation, and follow its pattern.

Done when every path you are about to touch has its routed standards and its neighbouring pattern named.

## 4. Map the coverage

Read the **Test levels** setting now, per [Settings](#settings).

**Every numbered user story in the issue gets its own test.** That list is the acceptance criteria (`/ep-to-story`'s `STORIES.md` `## Writing the story sentence`), so a story with no test is a promise nothing holds the build to.

A body with no numbered stories — a bug, an older story — maps its `## Acceptance` lines, or the bug's expected behaviour, instead; a surface those miss gets its numbered story.

Write the map before editing anything — story → the surface that proves it → the level → the setup, data, auth and cleanup it needs. `## Testing Decisions` names the level for the behaviours it covers; this step decides the rest, by the "proves" column of each level.

A surface the goal needs that no numbered story covers — the person without permission, the thing that is absent — gets its numbered story on the issue now, and its row here. The body is working material until the merge (`STORIES.md` `## Frozen once live`).

A line no level can prove — installing on a real device, a third-party dashboard — is proven by hand: its row names the manual check, and the PR body reports it as evidence.

**Each story lands at exactly one level, the cheapest that can catch its defect.** Coverage bought twice is paid for on every gate run. A rule proved at a lower level is settled there, and the journey covers only what the person sees when the rule applies to them. [`TEST-VALUE.md`](./TEST-VALUE.md) decides whether a test earns its place and at which level; read it before writing a row you are unsure of.

Done when every numbered story has a row in the map naming its level and its setup, and no story appears at two levels.

## 5. Build it test-first

Build at the seams the story agreed — named in the terms of [`SEAMS.md`](../to-story/SEAMS.md) — by [`TDD.md`](./TDD.md) — one red-green slice at a time, working the map row by row. Read it before the first test.

Test the externally observable behaviour, never the implementation. Reuse the fixtures, page objects and factories the suite already has, and copy the prior art the story pointed at rather than inventing a new test shape beside it.

Typecheck the package you are in with its own script, and run the single test file as you go, with the level's run command from **Test levels**; the full check comes next.

Done when every row of the map has a test that has been seen red, then green.

## 6. Validate

Read the **Scoped check** setting now, per [Settings](#settings), and run what it names for every part of the project the change touches. Review whatever a formatter changed.

A change to code that other parts depend on validates those parts too, not only the one you were aiming at — and so does a change that writes generated files into them.

Done when the check passes, or its failure is understood and fixed rather than worked around.

## 7. Recap the change

Read the **Recap** setting at the settings home, when it is set. Unset or **None**, go on to § 8. Otherwise run [`/ep-recap`](../recap/SKILL.md) on the branch, with what the diff cannot tell it: the coverage map, the check's result, and every open question, small fix and finding so far. It writes the page from the diff and shows it to the user.

Under **Write it and wait**, the user's answer decides: **Go on** is § 8; **Change something** returns to § 5 with the change, as new or amended map rows, then runs § 6 and this step again. A worker `/ep-orchestrate` started never waits.

Done when the setting is off, or the user has the page — and, under **Write it and wait** outside a `/ep-orchestrate` worker, has said go on.

## 8. Prove it

<!-- upstream: backnotprop/pstack skills/create-verification-skill/SKILL.md -->

Tests prove the code at its seams; the **proof** shows each story working where its user meets it. For each numbered user story, exercise the change through that surface — the app in a browser, the CLI, the endpoint, the job — started the way the project's agent files or **Test levels** say, and keep the **evidence**: the command and its output, the request and its response, or a screenshot.

Read the **App harness** setting at the settings home, when it is set. Where it names an app the change reaches — its own code, or a shared package or API it uses — prove the stories with that app's harness, per [`/ep-verify`](../verify/SKILL.md#prove-a-change); the rules below hold there too. Unset or **None**, go on without it.

- **The user's surface, or inconclusive.** A unit test, a compiling type or a call into the module shows the code, not the story: evidence from any other surface is reported as **inconclusive**, never as a pass.
- **A check you have seen fail.** A check written for this step — a script, a request with an expected response — runs once against `origin/<default>`, or with the change reverted, and comes out wrong before you trust it. One never seen failing proves nothing.
- **A measured target** — a **Measure** line in the story's `## Testing Decisions`, or an outcome that is a number — is proven by measuring it, per [`VERIFY.md`](./VERIFY.md). Read it before the first measurement.
- **A manual row** from § 4 — a real device, a third-party dashboard — keeps its manual check, reported as still to do.

Done when every numbered user story has evidence from its user's surface, or is reported as inconclusive or manual with the reason, and every measured target is met or reported with its numbers.

## 9. Review the diff

Run [`/ep-code-review`](../code-review/SKILL.md) against the merge-base, and pass it the story as its spec — the issue with its comments, or what the conversation settled when there is none. It reviews on two axes: **Standards**, whether the code follows the project's documented rules, and **Spec**, whether it does what the story asked.

Fix the Standards findings. A Spec finding naming a missing requirement means the feature is not done — go back to step 4, give the requirement its map row, and build it, rather than carrying the gap into the PR.

A fix the review asks for is new code: review what it changed before you go on. Before you fix, stage the reviewed work (`git add`, your own files) and note the tree `git write-tree` prints: `git diff <tree>` and any untracked file are then the fixes, and the skill runs on those alone. Before § 10, unstage your files where they become several commits (`git restore --staged -- <your files>`, with the old path of a renamed one).

Done when the diff has been reviewed, the fixes with it, and every finding is fixed or dispositioned with a stated reason.

## 10. Commit

Commit per [`GIT.md`](../router/GIT.md) `## Commits`: Conventional Commit subjects, each commit standing alone, written for the reader who finds it on the default branch. Check the messages against the project's commit rules yourself: § 9 ran before they existed.

Where the committed code is what § 9 reviewed, note the head SHA as the **reviewed** one, for `/ep-to-pr`'s `## Review` line.

Done when your work is committed and `git status` shows nothing of yours left behind.

## Hand off

Report the branch, the issue, what you built, the validation result, the reviewed SHA with its axes, the proof — each story's evidence, and each inconclusive or manual one —, the recap's path where § 7 wrote one, the blast radius `/ep-code-review` named with its evidence, every **small fix** you committed, every larger finding, and every **open question** you are leaving — the calls that are the user's. Then [`/ep-to-pr`](../to-pr/SKILL.md) opens the pull request, carrying the proof, the blast radius, the findings and the questions into its body, and [`/ep-ship`](../ship/SKILL.md) carries it to merged and into production.

## Guardrails

- **The story's goal is this branch's scope.** A **small fix**, a **sibling** and a larger finding each go where the [Vocabulary](../router/VOCABULARY.md) sends them.
- **Validation is evidence.** Make the code satisfy the gate, and leave the gate's config alone. The same holds for the tests once red ([`TDD.md`](./TDD.md) `## Rules of the loop`) and for a measured target's harness (`VERIFY.md`).
- **A test you had to reach into the implementation to write is telling you the seam is wrong.** Raise it rather than reaching further.

## Settings

This skill asks for two **settings** when they are missing: **Test levels** at § 4, defined in `/ep` `## Settings` and shared with the other skills that name a level, and its own **Scoped check** at § 6.

1. **The settings home.** The `## Agent skills` block of the root `AGENTS.md` or `CLAUDE.md` names it. Neither file: ask which to create, `AGENTS.md` first. Not named: ask where, offering `docs/agents/<topic>.md` first (one `##` heading per setting, named as the setting; other headings are the project's own notes). Record the answer in that block, creating it when missing: `` `ep-*` settings: `docs/agents/<topic>.md`, one heading per setting. ``
2. **The setting.** Present there: use it, and ask nothing.
3. **Missing.** Ask its question below with the follow-up its option needs, recommended answer first. Write the answer at the settings home, say where it went, then continue.

It also reads **Tracker** and **Checkout** (§ 1), **Labels** and **Scopes** (§ 2), **Recap** (§ 7, defined by `/ep-recap`) and **App harness** (§ 8, defined by `/ep-verify`) where they are set, and never asks for them.

### Scoped check

Topic `validation`. Question: *Which commands validate a change, by what it touches?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **A document** | The file and heading that hold the table | The agent files already have a validation section |
| **This table** | One row per kind of change — a package, a layer, root files — and the commands it runs, in order | The project has several packages or products with their own checks |
| **These commands** | The commands, in order, such as `pnpm lint`, `pnpm typecheck`, `pnpm test` — or one script that runs them all | One package: the same commands validate every change |

Propose the commands from the root and package `package.json` scripts, run with the package manager the lockfile names: format first, then lint, typecheck and tests, where each exists.

This is the fast run while building. **Full suite** (`/ep`) proves the branch once, on its head commit, before the PR.
