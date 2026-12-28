# Upstream

Parts of this pack are adapted from [mattpocock/skills](https://github.com/mattpocock/skills), from [backnotprop/pstack](https://github.com/backnotprop/pstack) and from [t3dotgg/tstack](https://github.com/t3dotgg/tstack), each under its MIT license ([`NOTICE`](./NOTICE)). This file records where each upstream file went, and the upstream commit it was last synced from. It is for maintainers: the CLI does not install it.

**Synced from:** `0cf239c83ccd814b53e8d526dd7bef0e9a49aca3` (2026-12-16).

## Where each file went

Every place that took upstream text carries a marker naming its source, such as `<!-- upstream: mattpocock/skills skills/engineering/tdd/SKILL.md -->`. Search for `<!-- upstream:` to find them all.

| Upstream file | Went to | How |
| --- | --- | --- |
| `skills/engineering/tdd/SKILL.md` | `skills/implement/TDD.md` | Merged. Seams come from the story; refactoring points at implement § 9. |
| `skills/engineering/tdd/tests.md` | `skills/implement/TDD.md` `## What a good test is` | Cut to its rules; the samples are not taken. |
| `skills/engineering/tdd/mocking.md` | `skills/implement/TDD.md` `## What a good test is` | Cut to where to mock; the samples are not taken. |
| `skills/engineering/codebase-design/SKILL.md` | `skills/to-story/SEAMS.md` | Merged. Read at to-story § 3, cited by implement and diagnose. |
| `skills/engineering/codebase-design/DEEPENING.md` | `skills/to-story/SEAMS.md`, the last two sections | Merged as a table. |
| `skills/engineering/codebase-design/DESIGN-IT-TWICE.md` | `skills/architect/DESIGN-IT-TWICE.md` | Moved beside its one caller; points at `SEAMS.md`, and serves a new feature's interface as well as a deepening. |
| `skills/engineering/domain-modeling/SKILL.md` | `skills/grill/SKILL.md` § 3, and `skills/router/DECISIONS.md` | Split. The session habits went to grill; where the files live and when to write them went to DECISIONS.md. |
| `skills/engineering/domain-modeling/GLOSSARY-FORMAT.md` | `skills/router/GLOSSARY-FORMAT.md` | Adopted. The pack also accepts the older `CONTEXT.md` names. |
| `skills/engineering/domain-modeling/ADR-FORMAT.md` | `skills/router/ADR-FORMAT.md` | Merged with the pack's own ADR rules. |
| `skills/productivity/grilling/SKILL.md` | `skills/grill/SKILL.md` § 2 | Adopted, with a facts-first step and a hand-on step. |
| `skills/engineering/grill-with-docs/SKILL.md` | `skills/grill/SKILL.md` | Folded in: grill always keeps the glossary. |
| `skills/productivity/grill-me/SKILL.md` | `skills/grill/SKILL.md` | Folded in: a one-line alias upstream. |
| `skills/engineering/diagnosing-bugs/SKILL.md` | `skills/diagnose/SKILL.md` | Adopted. Adds the issue, the branch, validation and the hand-off to to-pr. |
| `skills/engineering/diagnosing-bugs/scripts/hitl-loop.template.sh` | `skills/diagnose/scripts/hitl-loop.template.sh` | Copied unchanged. |
| `skills/engineering/improve-codebase-architecture/SKILL.md` | `skills/architect/SCAN.md` | Reshaped. Upstream's whole-codebase scan runs only on request, over a named area. The skill's §§ 1–4 — designing a feature or judging a design — are the pack's own, and model-invoked. |
| `skills/engineering/improve-codebase-architecture/HTML-REPORT.md` | `skills/architect/HTML-REPORT.md` | Adopted; vocabulary from `SEAMS.md`, Tailwind and Mermaid pinned to exact versions, a viewport meta added. |
| `skills/productivity/handoff/SKILL.md` | `skills/router/HANDOFF.md` | Merged: `/ep handoff`. |
| `skills/productivity/writing-for-agents/SKILL.md` | `skills/writing-for-agents/SKILL.md` | Adapted. The rules for current models diverge on purpose: a weak word is deleted and the bar raised in the completion criterion, never replaced by an intensifier; prohibitions are scoped and give their reason; size limits, degrees of freedom, delegation, ownership and examples are the pack's. `## Encode the lesson` is the pack's own (see pstack below), and so are `MODELS.md`, `AUDIT.md` and `scripts/scan.mjs`. |
| `skills/productivity/writing-for-agents/SKILL-MECHANICS.md` | `skills/writing-for-agents/SKILL-MECHANICS.md` | Copied. |
| `skills/engineering/resolving-merge-conflicts/SKILL.md` | `skills/router/GIT.md` `## Catching up with the default branch` | Merged. Deleted upstream at `daa01d8`; nothing left to sync. |
| `skills/engineering/triage/SKILL.md`, `OUT-OF-SCOPE.md` | `skills/triage/SKILL.md` §§ 1, 2 and 7 | Ideas only, in the pack's words: resume from an earlier triage note; reproduce a bug's claim; surface an earlier refusal, kept as an ADR rather than in `.out-of-scope/`; the two-part needs-info note; a marker on every comment it posts. Its state machine and labels stay the pack's own. |
| `skills/engineering/setup-matt-pocock-skills/issue-tracker-github.md` | `skills/to-story/SPLITTING.md` `## GitHub mechanics`, and `skills/router/SETTINGS.md` **Tracker** | The native `gh` sub-issue and blocking flags, with the REST calls kept for an older `gh`; the fork check. |
| `skills/engineering/code-review/SKILL.md` | `skills/code-review/SKILL.md` §§ 1 and 4 | Ideas only: the diff reads the working tree with the commits (`git diff --merge-base`) plus the untracked files, and the sub-agents' reports carry no word cap. The two-axis review itself is the pack's own. |
| `skills/engineering/pr/SKILL.md` | `skills/to-pr/PICTURES.md`, and `skills/to-pr/SKILL.md` § 4 | Ideas only: the menu of pictures (by way of Dex Horthy's `show-me`, credited in upstream's `CREDITS.md`), before-and-after proof, and **Merge danger** — the door and the blast radius, fed by `/ep-code-review`. Its template is not taken: the pack's body keeps its own headings, and `/ep-babysit` holds a one-way door. |
| `skills/engineering/retro/SKILL.md` | `skills/retro/SKILL.md` | Reshaped into the pack's steps: moments with citations, the lenses, each fix on `writing-for-agents`' rung ladder, accepted fixes leaving as stories or branches. The pack lens is new. |
| `skills/in-progress/ea/SKILL.md` (was `chief-of-staff`) | `skills/retro/SKILL.md` § 1 | One idea: retro the parked runs first, then one in five. |
| `skills/engineering/prototype/SKILL.md` | `skills/grill/SKILL.md` § 2 | Cut down to its shared rules, as a way to answer a question that has to be seen. `LOGIC.md` and `UI.md` are not taken. |
| `skills/engineering/ask-matt/PHASE-BOUNDARIES.md` | `skills/router/SKILL.md` § 4, **Context hygiene** | The decision at a boundary, and its order: continue, clear, hand off, compact. |
| `skills/in-progress/claude-handoff/SKILL.md` | `skills/router/HANDOFF.md` | One idea: offer to start the fresh agent with the document. |

Every `agents/openai.yaml` is skipped: the pack's own install handles each agent.

**Wording that diverges on purpose.** Current models over-apply an intensifier and run a standing subagent count on work that needs none, so the pack rewrites these upstream lines: grill's _relentlessly_ and its always-a-subagent lookup, diagnose's "refuse to give up", STORIES' "A LONG, numbered list", and DESIGN-IT-TWICE's "3+ sub-agents". A sync keeps the pack's wording and sorts an upstream change that brings one back under **Conflicts**.

Not taken at all, and why:

- `implement-spec`, and `to-tickets`' many thin tickets per plan — several tickets on one branch, where the pack holds one goal, one story, one PR. `to-spec` and `implement` are covered by `/ep-to-story` and `/ep-implement`, and `research` by the pack's own.
- `wayfinder` — a map of decisions across many sessions; the pack writes an epic by hand ([`SPLITTING.md`](./skills/to-story/SPLITTING.md)).
- `git-guardrails-claude-code` — it blocks `git push`, which `/ep-ship` runs.
- `wizard`, `teach`, `wait-what`, `to-questionnaire`, `loop-me`, `software-factory`, `setup-ts-deep-modules`, `ea`'s memory wiki and recurring jobs, `perfect-docs` (a human docs site's target state), the `writing-*` skills and the `misc` course tooling — outside a delivery pack.

A project that wants one installs it from upstream.

## backnotprop/pstack

[backnotprop/pstack](https://github.com/backnotprop/pstack) mirrors Lauren Tan's [Cursor pstack](https://github.com/cursor/plugins/tree/main/pstack). The pack took a few **ideas** from it, rewritten in the pack's words, never its text, so there is nothing to sync line by line. Each place carries a `<!-- upstream: backnotprop/pstack … -->` marker.

**Read at:** `c3464c11c60b1352d5e8f5f0428a3a6943837568` (2026-11-20).

| pstack file | Went to | Idea |
| --- | --- | --- |
| `skills/poteto-mode/playbooks/hillclimb.md` | `skills/implement/VERIFY.md` | A frozen harness, one change per round, keep or revert, a stop that a lucky round cannot trigger. |
| `skills/benchmark-checklist/SKILL.md` | `skills/implement/VERIFY.md` `## Explain the number` | Name what limits the number, check the work ran, compare fairly, end to end; otherwise inconclusive. |
| `skills/create-verification-skill/SKILL.md` | `skills/implement/SKILL.md` § 8 | Prove the story on the user's surface; a check never seen failing proves nothing. |
| `skills/create-verification-skill/SKILL.md` | `skills/verify/SKILL.md`, `BUILD.md`, `HARNESS.md` | What was learned about running the app is kept in the project: launch, health check, drive, evidence that outlives cleanup, a map of the features. The single file per app, the scripts that stay in the skill, the rules, the exploration, naming the apps a change reaches, and the checks on the run itself are the pack's. |
| `skills/principle-attack-the-premise/SKILL.md` | `skills/diagnose/SKILL.md` § 5 | After two failed fixes on one premise, test the premise. |
| `skills/blast-radius/SKILL.md` | `skills/code-review/SKILL.md` § 4 | The one fact a change is safe because of, with ranked evidence. |
| `skills/correct/SKILL.md` | `skills/writing-for-agents/SKILL.md` `## Encode the lesson` | Fix a repeated mistake on the highest rung that holds; prose last. |
| `skills/principle-fix-root-causes/SKILL.md`, `skills/why/SKILL.md` | `skills/diagnose/SKILL.md` § 5 | Is the state that set off the symptom legitimate? If not, a guard at the crash site hides the bug: fix where it went wrong. Read the commit and PR that added a guard before changing it. |
| `automations/benny/skills/reproduce-and-fix-issues/SKILL.md` | `skills/diagnose/SKILL.md`, before § 1 | Look for a fix that already exists, and prove it red without and green with it. |
| `automations/benny/skills/triage-issue-reports/SKILL.md` | `skills/triage/SKILL.md` § 2 | A bug filed after its fix shipped is a regression, not a duplicate to close. |
| `skills/principle-test-behavior-not-implementation/SKILL.md` | `skills/implement/TDD.md` `## Anti-patterns`, and `TEST-VALUE.md` | Pair an absence with a sibling where it happens; assert the error's type, not its message. |

Not taken, and why: opt-in TDD (the pack tests every story), several narrow PRs per goal (one goal, one PR), never blocking on the human (open questions stay the user's, and `poteto-mode/worker.md` repeats it), arenas, `interrogate`'s multi-model review and per-PR verification swarms (their cost outweighs a single feature), `show-me-your-work`'s transcript audit, `figure-it-out`, and skills that edit themselves. The code-design principles (`principle-boundary-discipline`, `type-system-discipline` and the like) are the project's standards to set, which `/ep-code-review` already defers to.

## Syncing

Ask an agent to sync this pack with upstream, pointing it at this file. It:

1. **Fetches upstream** and diffs every file in the table from the **Synced from** commit to upstream's head — `git diff <synced>..HEAD -- <path>` in a clone. A file listed as not taken is diffed too: a change there may make it worth taking.
2. **Lists the new upstream skills and the deleted ones** since that commit, so a new one gets a decision.
3. **Sorts every change** into one of three:
   - **Adopt** — an improvement that fits the pack. Apply it at the marked place, in the pack's own style and words, the way the "How" column says the file was adapted.
   - **Already covered** — the pack already says it, often in another skill.
   - **Conflicts** — it contradicts a pack rule, such as the glossary names, a setting, or the board. Skip it, and give the reason.
4. **Shows the sorted list** to the maintainer before editing, and applies only what they accept.
5. **Checks the pack** — `npm test`, then a build — and updates **Synced from** and this table.

Done when every upstream change since the last sync is adopted, covered or rejected with a reason, and **Synced from** names the new commit.

## t3dotgg/tstack

[t3dotgg/tstack](https://github.com/t3dotgg/tstack) is Theo Browne's set of everyday skills. The pack adapted one of them and took a few ideas from others, in its own words. Its markers name the file by URL, since its paths would read as the pack's own skills.

**Read at:** `b4260d887cf22bd26617cdf86847138577d46414` (2026-12-13).

| Upstream file | Went to | How |
| --- | --- | --- |
| `skills/catch-up/SKILL.md` | `skills/catch-up/SKILL.md` | Adapted. The verdicts gain **Merged**, which follows the PR home through `/ep-ship` § 2 and § 3; dropping needs linked evidence, and whether work is still worth doing is the user's call. Cleanup goes through the **Checkout** setting, the summary's next step names the skill that takes it, and `/ep-orchestrate` sends it to the threads its workers leave. Never merges, as upstream |
| `skills/modernize/SKILL.md` | `skills/catch-up/SKILL.md` § 3C | Ideas only: a clean rebase does not prove the design still fits; check what landed since the branch left, and stop before pushing when it no longer fits |
| `skills/full-send/SKILL.md`, `skills/babysit-pr/SKILL.md` | `skills/babysit/SKILL.md` § 9, `skills/ship/SKILL.md` § 1 | Ideas only: a PR behind its base, or whose files the base changed since, is rebased before the merge; never `--admin`; wait with the harness's PR watcher, and unwatch before asking or stopping |
| `skills/full-stop/SKILL.md` | `skills/babysit/SKILL.md` **Who merges**, and its guardrails | Ideas only: a run can stop at a PR ready for the user to merge, by a setting or a prompt that says "full stop", with auto-merge turned off; a PR the user pushes back on is a draft until it is settled. The `WIP:` title prefix is not taken: the PR title is a conventional commit that a squash merge keeps |
| `skills/file-pr/SKILL.md` | `skills/router/GIT.md` `## Naming an issue, a PR and a branch` | Ideas only: a title names the outcome, not the mechanism |
| `skills/babysit-pr/SKILL.md`, `skills/file-pr/SKILL.md` | `skills/router/SKILL.md` `## Working rules` | Ideas only: under a spent GraphQL rate limit, carry on through REST |

Not taken, and why:

- `scripts/pr-wait` — a Python watcher in a Node pack; the harness's PR watcher covers T3 Code, and `gh … --watch` the rest.
- `council`, `sol-loop` — review by models from other providers; a possible kind of **External reviewers** later, not part of this adoption.
- `leaving-pr-comments` — the pack's comments open with a bold marker line of their own.
- `takeover` — finishing someone else's work is a route through `/ep-catch-up` and `/ep-ship` today.
- Stopping when review fixes grow the PR — the pack lands a fix the goal needs, and defers the rest under **Found in passing**.

