---
name: router
description: Ask what to do with a request, and get walked through it. The router over the ep-* skills. `/ep handoff` hands the thread to a fresh agent.
disable-model-invocation: true
metadata:
  pack: epicparty/skills
  version: 0.12.0
---

# EP

A request arrives — a feature, a bug, a half-formed idea, a question. `/ep` reads its **shape**, names the **route** through the `ep-*` skills, and walks that route to the end.

The user asked for their thing done. Routing is your job.

Called as `/ep handoff`, follow [`HANDOFF.md`](./HANDOFF.md) and nothing else here.

**The route's destination is one merged PR, deployed, and a clean default branch to start the next task from** — unless the request was a question. Everything below is sized to that.

## 1. Read the shape

Three facts decide the route, and all are cheap to establish:

- **Provenance** — does an issue already describe this work? The user may not know. When they named none, search the tracker with the request's own nouns, closed issues included. The tracker is the **Tracker** setting when the settings home has one — read it, never ask for it — or GitHub when `gh repo view` finds the repo; with neither, say no tracker was searched. On GitHub: `gh issue list --search "<keywords>" --state all`, then `gh issue view <n> --comments` on a hit. A hit describing the same work is the provenance; an adjacent one is context. An issue that already specs the work is a grilling you do not need to run.
- **Where it lands** — the product, package or area of the project the work belongs to, in the glossary's words. A request that names the wrong one, or none where several fit, gets that settled before anything else.
- **What is unsettled** — the decisions this work turns on that nobody has made. A request with none is buildable now. A request with a few gets them asked, one at a time ([Working rules](#working-rules)); only one whose decisions turn on each other has earned a grilling.

When the request touches code you have not read this session, run `/ep-explore` to establish them. It is the default first move, not an optional one, and its brief counts for the route: a route that starts at `/ep-explore` continues from that brief rather than running it again.

Done when you can name the issue this work came from or say it has none, name where it lands, and list what is still unsettled.

## 2. Pick the route

| What arrived | The route |
| --- | --- |
| An idea you want stress-tested before anyone builds it | `/ep-grill` → `/ep-to-story` → `/ep-triage` → `/ep-implement` → `/ep-to-pr` → `/ep-ship` |
| A feature understood well enough to build | `/ep-explore` → `/ep-to-story` → `/ep-triage` → `/ep-implement` → `/ep-to-pr` → `/ep-ship` |
| An issue already written and Ready | `/ep-implement` → `/ep-to-pr` → `/ep-ship` |
| An issue you are not sure is still right — old, thin, or mislabelled | `/ep-triage`, then the route its verdict names |
| Small and obvious — one seam, no decisions | `/ep-implement` → `/ep-to-pr` → `/ep-ship` |
| Something is broken, failing or slow | `/ep-diagnose` — a loop that goes **red** on the bug before any theorising — then `/ep-to-pr` → `/ep-ship` |
| A feature whose shape is the question — new modules, seams nobody has placed, a design to judge | `/ep-explore` → `/ep-architect` → `/ep-to-story` → `/ep-triage` → `/ep-implement` → `/ep-to-pr` → `/ep-ship` |
| Code in a named area that is hard to change or test | `/ep-architect`'s area scan, then the chosen refactor rejoins at `/ep-to-story` |
| A question about facts outside this repo | `/ep-research`. Ends in findings, and a published note when they are worth keeping, not a PR |
| A question about this codebase | `/ep-explore`, then answer. Ends in an answer, not a PR — say so rather than inventing work |
| What is outdated, or what a new release brings | `/ep-outdated`. Ends in a report, not a PR |
| Dependencies to upgrade — named packages, or all of them | `/ep-upgrade` → `/ep-to-pr` → `/ep-ship`. No story |
| A branch to understand before reading its diff — what it changed, the calls made, where to look | `/ep-recap`. Ends in a page to read, not a PR |
| An app to prove by using it — "verify this", "click through it", "is any screen broken?" — or a harness to build for that | `/ep-verify`. Exploring ends in findings; building the harness ends in a branch, then `/ep-to-pr` → `/ep-ship` |
| A committed branch with no PR | `/ep-to-pr` → `/ep-ship` |
| An open PR that needs carrying to merged | `/ep-ship` |
| An old thread to pick back up — "catch me up", "is anything left?", "can we settle this?" | `/ep-catch-up`. Clears the thread out when its work merged or is no longer needed, or brings it up to date and names the next step. It never merges |
| An idea to keep, not to build now — "save it as an idea" | A draft in the board's Ideas stage ([`BOARD.md`](./BOARD.md#github-projects-commands)). Ends in the draft, not a PR |
| "Check the board", "update the statuses" | [Checking the board](./BOARD.md#checking-the-board). Ends in a report of every card moved, not a PR |
| Missing translations, or an incomplete message catalog | `/ep-translate` → `/ep-to-pr` → `/ep-ship`. No story |
| A release to cut — the merged changes are ready to ship together | `/ep-release`. Ends in a published version, not a PR of the work |
| Several stories marked to start, or named together | `/ep-orchestrate` — the coordinator walks them in sequence or starts a worker per story, and prints where each one stands |
| A session to learn from — one that went slow or wrong, or the stories a `/ep-orchestrate` run parked | `/ep-retro`, which the user types. Ends in ranked proposals, and a story or a branch for each one they accept |

Where two rows fit, the unsettled decisions choose: decisions that turn on each other, and the request is an idea to grill; a few or none, and it is a feature to build, with the questions asked on the way. `/ep-triage` after `/ep-to-story` is quick — a story written to the bar earns its ready label in one pass — and it keeps the labels with the one skill that owns them.

Editing an existing issue needs no skill — the story rules in `/ep-to-story` govern it, and a story whose work is on the default branch is frozen.

Done when you can name the route and the property of the request that chose it.

A request that asks only for the route reads the shape from what is cheap — the tracker and the glossary, not a full `/ep-explore` — names the route, and stops. It asks no settings. Its report is § 5's shape at its smallest: the route and the property that chose it under **Details**, a one-line **TL;DR**, and **Your turn** with the open decisions, if any.

## 3. Tell the user the route

Before any of it starts, lay out what is about to happen to **their** request, in their terms: the stages in order, and where they have to be present live. A skill name is fine shorthand; reciting this file is not.

```
Here's the plan for the invite-links feature:
1. I'll ask you the three open decisions, one at a time, each with my recommendation.
2. Story from that conversation, published as one issue.
3. Implement it on a branch, test-first, and review the diff.
4. Open the PR, drive it to green, merge it, confirm the deploy landed, and put you back on a clean default branch.
```

Name the settings the route's skills will ask for that are still unset, and ask them now, the way `/ep-setup` would for those skills: the walk then asks nothing, and the user is not called back mid-route for a one-line answer.

Flag the **HITL** stages hardest — the questions, and a grilling when the route has one, are worked *with* the user, and they stall silently when the user wanders off. An agent that answers its own questions has skipped the only part the user was needed for.

Done when every stage is named in order, the HITL ones are flagged as needing the user live, and the route's unset settings are answered or skipped.

## 4. Walk it

<!-- upstream: mattpocock/skills skills/engineering/ask-matt/PHASE-BOUNDARIES.md -->

Follow the skills the route names, and keep the three rules that bind every route:

- **Context hygiene.** The questions, any grilling, and the story stay in one unbroken window, so both build on the same thinking. `/ep-implement` then starts fresh from the issue. Decide what to keep at a **boundary** between stages, never inside one: mid-stage, finish it, or send the rest to a subagent. At a boundary, carry on while the next stage needs this one's reasoning verbatim and the window has room; clear when nothing here bears on what comes next; [hand off](#hand-off) when the work travels — another harness, another checkout, a colleague; otherwise compact, naming the next stage, so the summary keeps what it needs.
- **Re-route when the work says so.** A route is a reading of the request, and the request gets clearer as you work it. An "obvious" change that opens three decisions has earned its questions, and one whose decisions turn on each other has earned a grilling; fog that burns off in exploration drops straight to `/ep-to-story`. Say when you change route and why.
- **Say where you are at each boundary.** One line as a stage ends: what it produced, and the stage that runs next.

Every skill on a route reaches a skill by its name. Reading one off disk works too — following a skill you have read is the same as invoking it.

Done when every stage the route named has run, and any re-route is on the record with the property of the work that forced it.

## 5. Report

The shape is `/ep-ship` § 4 — **Details**, then **TL;DR**, then **Your turn** last, because the user reads the chat from the bottom — and a route that reached `/ep-ship` has already produced it. Add the route you walked and any re-route, then stop. The same report twice is one report and one restatement.

Every `ep-*` skill run alone that defines no report of its own ends in this shape too.

A route that ended anywhere else takes the same three sections at whatever size it earned: an answer, a research note's link, or a stage that stalled. Where it stalled, the details name the condition and who owns it, the TL;DR says so, and **Your turn** closes with what only they can unblock.

## Hand off

On `/ep handoff`, or when a thread fills before the work reaches a durable home, follow [`HANDOFF.md`](./HANDOFF.md): one document a fresh agent can continue from.

## Vocabulary

Every `ep-*` skill on a route uses six terms — **open question**, **sibling**, **small fix**, **security gap**, **Found in passing** and **As you recommend** — and [`VOCABULARY.md`](./VOCABULARY.md) defines them, with what to do with each.

A finding earns a durable home in exactly four cases: the user asked for one, it becomes a story on the tracker, it is a decision that earns an ADR ([`DECISIONS.md`](./DECISIONS.md)), or it is context the project's agent files genuinely lack. Otherwise a new file or a new section is work nobody requested, nobody reviewed, and nobody maintains.

## Working rules

Every `ep-*` skill works by these, in every checkout.

- **Preserve work you did not write.** The tree may be dirty, and humans and other agents may write to it at the same time. A `git status` change after one of your commands does not prove you caused it. Discard a change — `git checkout --`, `git restore`, `git stash`, a reset — only after you show that you caused it, show the diff, and ask. When in doubt, leave the tree alone.
- **Ask the decisions one at a time; grill only a tree.** Decisions only the user can make go to them **one question at a time**, through the harness's question tool where it has one — such as Claude Code's `AskUserQuestion` — and in plain chat where it has none. The user may answer one, leave, and come back to the next one waiting. Each question stands on its own: the context it needs inside the question, since the dialog may be all the user sees, and your recommended answer as the first option. The work waits for the answers, and that is the whole exchange. [`/ep-grill`](../grill/SKILL.md) runs only when the user asks for it, or when the decisions turn on each other so tightly that no list can be written up front — each answer would change the next questions.
- **Do not agree by default.** A flawed premise or a non-standard approach gets corrected when you see it, not after it is built.
- **Weigh what you propose.** Every story, fix, guard or follow-up you put to the user carries its weighing in the same message: what it buys, what it costs to build, run and keep, what it can break, and your verdict — worth it or not worth it. First check the facts the verdict turns on: how often the problem happens, and whom it reaches. A finding you named and work a hand-off leaves you are proposals too, until someone has weighed them.
- **Naming an issue in prose.** Every `ep-*` skill names an issue with the **Tracker** setting's prefix in chat replies, reports, issue and PR bodies, and commit bodies. A form the tracker parses keeps the tracker's own syntax: on GitHub, `Closes #<n>`, `Part of #<n>` and `Refines #<n>` keep `#`, because GitHub closes the issue or writes the backlink from them, and an `EP-` string would be inert text. In a chat reply, a report or a PR body, an issue is a **link**, and its first mention carries its title in bold — `[EP-42](<url>) **"<title>"**` — read from the tracker, never from memory. Later mentions are the bare link. A fixed-width table that already has a title column is exempt.
- **GitHub's rate limit.** When `gh` fails on a spent GraphQL limit (`gh api rate_limit --jq .resources.graphql`), carry on through REST, which `gh api` reaches with its own budget: `gh api repos/<owner>/<repo>/pulls/<n>`, `.../commits/<sha>/check-runs`, and `gh api repos/<owner>/<repo>/pulls -f title=… -f head=… -f base=… -F body=@<file>` to open a PR. Resolving a review thread has no REST form: wait for the limit's reset, which the same call names.
- **No remote.** Where `git remote` lists none, the work ends in commits on a local branch, and `origin/<default>` reads as the local default branch. A skill that pushes, opens a PR, merges or deploys stops there and says so, and the settings only those skills read — **Merge strategy**, **Full suite**, **External reviewers** and **Deploy** — are not asked.
- **Git** — how work is committed, named, merged and caught up — is [`GIT.md`](./GIT.md).
- **Board** — how a project board's stages are kept, where the project has one — is [`BOARD.md`](./BOARD.md).
- **Decisions** — where a decision the work makes is written down, and how the glossary and the ADRs are read — are [`DECISIONS.md`](./DECISIONS.md).

## Settings

The skills on a route share the **settings** defined here. A skill that writes to what a setting names asks for it per these steps when it is missing; a skill that only looks something up reads it when it is set and never asks.

1. **The settings home.** The `## Agent skills` block of the root `AGENTS.md` or `CLAUDE.md` names it. Neither file: ask which to create, `AGENTS.md` first. Not named: ask where, offering `docs/agents/<topic>.md` first (one `##` heading per setting, named as the setting; other headings are the project's own notes). Record the answer in that block, creating it when missing: `` `ep-*` settings: `docs/agents/<topic>.md`, one heading per setting. ``
2. **The setting.** Present there: use it, and ask nothing.
3. **Missing.** Ask its question below with the follow-up its option needs, recommended answer first. Write the answer at the settings home, say where it went, then continue.

The questions are in [`SETTINGS.md`](./SETTINGS.md) `## Settings`: **Tracker**, **Labels**, **Scopes**, **Merge strategy**, **Test levels**, **Full suite**, **Checkout**, **Found in passing** and **Releases**. A set value is enough to work from. Open the file when one is missing or changes, and for what these mean to a skill:

- **Tracker** at **None** or **Another tracker**, and the first issue filed in a fork.
- **Checkout** at **This checkout**: its setup and its cleanup.
- **Labels** at **The defaults**: the label of each role. At any value, a label the tracker lacks is named in the report, never created.
- **Found in passing**: the prompt that starts a run overrides it.
- The **Bump rules**, under **Releases**.

## Guardrails

- **The pull to start coding is strongest on the requests that least deserve it.** A big vague ask feels fastest to attack directly, and it is exactly the one where ten minutes of questions saves a week of building the wrong thing.
- **A request outside these routes just gets done.** Not everything is a feature. When no route fits, do the thing and say that is what you did.
