# @epicparty/skills

## 0.18.0

### Minor Changes

- [#71](https://github.com/epicparty/skills/pull/71) [`ebbbe89`](https://github.com/epicparty/skills/commit/ebbbe896848987e85b8928a5704437db432a7989) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `router`, `orchestrate`, `to-story`, `triage`, `ship`: one script, `scripts/board.sh` in the router's folder, finds an issue's card on a GitHub project board, moves it, shows its status, and saves an idea as a draft. It replaces the commands that an agent typed by hand.

- [#71](https://github.com/epicparty/skills/pull/71) [`ebbbe89`](https://github.com/epicparty/skills/commit/ebbbe896848987e85b8928a5704437db432a7989) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `babysit`, `implement`, `to-pr`: each commit is reviewed once. The pull request body has a new `## Review` line, with the head that the review read. `babysit` reviews only the commits after that head, and the whole diff when the line is missing. A rebase that changes no commit adds nothing to review, and the line on a pull request from a fork is not trusted. The merge gate still asks that every commit had its review, and the merge is pinned to the head that the gate judged.

- [#71](https://github.com/epicparty/skills/pull/71) [`ebbbe89`](https://github.com/epicparty/skills/commit/ebbbe896848987e85b8928a5704437db432a7989) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `code-review`: a diff of under about 50 lines in one package gets both axes in one context, with no sub-agent, and the report says so. A larger diff, and any diff that touches access rights, secrets or a migration, still gets one sub-agent per axis. On a range, the Spec axis no longer reports earlier commits' work as missing.

- [#71](https://github.com/epicparty/skills/pull/71) [`ebbbe89`](https://github.com/epicparty/skills/commit/ebbbe896848987e85b8928a5704437db432a7989) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `translate`: a new skill, `<prefix>-translate`, fills the missing translations and the fuzzy ones in a project's `.po` message catalogs: it extracts, finds the gaps without reading whole catalogs, translates and compiles. It never writes legal text. A new setting, **Message catalogs**, holds the project's commands, catalog paths and protected terms.

### Patch Changes

- [#71](https://github.com/epicparty/skills/pull/71) [`ebbbe89`](https://github.com/epicparty/skills/commit/ebbbe896848987e85b8928a5704437db432a7989) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `outdated`, `upgrade`: run a fixed version of `taze`. The bare name downloaded and ran the newest release at each use.

- [#71](https://github.com/epicparty/skills/pull/71) [`ebbbe89`](https://github.com/epicparty/skills/commit/ebbbe896848987e85b8928a5704437db432a7989) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `architect`, `babysit`, `catch-up`, `copy`, `diagnose`, `explore`, `grill`, `implement`, `orchestrate`, `outdated`, `recap`, `release`, `research`, `router`, `setup`, `ship`, `to-pr`, `to-story`, `triage`, `upgrade`, `verify`, `writing-for-agents`: the same rules in fewer words. A part that only some runs need is now in its own file, opened when it is needed: the settings' questions, the hand-off, the ADR format, the coordinator, the claim, the external reviewers, building a harness, and the architecture scan. Rules that were said twice are said once, eight descriptions are shorter, and `implement` judges a test by named checks and no longer by a score. The steps for a flaky test moved from `implement` to `diagnose`. `babysit` and `to-pr` run the full suite once, on a head that will not change, and `to-pr` adds the changeset before that run.

## 0.17.0

### Minor Changes

- [#68](https://github.com/epicparty/skills/pull/68) [`871b1bb`](https://github.com/epicparty/skills/commit/871b1bb0caecc4a5404b5bd5bd4f1cdf4d671e31) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `verify`: what the first uses of its new mode asked for. The look at a screen and the explorer's rules now see the controls that only a role tells, links and radio buttons included, which some frameworks draw as plain elements: an unnamed one no longer passes. A rule of the app's own that gives something time keeps the explorer on the page for all of it, also after a slow load. An exploration no longer calls a popup broken that it reopened while it was still closing, takes a query in another order for the same screen, and keeps every screen it reached in a file. The instructions show how to give a rule extra time on a load only. Where a tool of the project runs the app, the new `running` command leaves an app alone that is still starting, `doctor` says to stop the copy before starting a new one, and `stop` gives the tool five minutes and shows why it failed. The instructions name the variables that a tool built on `systemd --user` needs.

## 0.16.0

### Minor Changes

- [#66](https://github.com/epicparty/skills/pull/66) [`9fa96b9`](https://github.com/epicparty/skills/commit/9fa96b9f02a236592e034a0cdf115d76b07e456e) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `verify`: what its first real uses asked for. An app that a tool of the project runs, on a port and an address of its own, can now have a harness: `up`, `address` and `stop` in its run block name that tool's commands, and an app that was already running is left alone. A walk checks the general rules as well, on each screen, without the explorer. Runs are more honest: they say how long they really explored, tell apart screens that differ only in the query or the hash, no longer take a field's value for its name, and stay long enough for a rule with a time limit to fail. A control with a known defect can be avoided, so it no longer ends every run. The instructions now warn that a copy sees your real home folder, and how to give it one of its own.

## 0.15.0

### Minor Changes

- [#64](https://github.com/epicparty/skills/pull/64) [`ba10d07`](https://github.com/epicparty/skills/commit/ba10d075f9c9cd993fbcc2f6f48b41eb770b6703) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `verify`, `implement`, `router`: a new skill, `<prefix>-verify`, proves a change by using the running app, on a disposable copy, in every app the change reaches — in a monorepo, also the ones that only share the changed package. Your project gets one Markdown file per app, with how to run it, a map of its features and the rules that must always hold, and nothing else: the scripts stay in the skill. For a web app it also brings 13 ready rules and an explorer that presses its way through the app, and that says when a run proved nothing; the explorer is downloaded once per machine, about 50 MB, into your cache. It is opt-in, through the new **App harness** setting: with it unset, `<prefix>-implement` proves a story as before. Native apps can be walked, not explored yet.

## 0.14.0

### Minor Changes

- [#62](https://github.com/epicparty/skills/pull/62) [`1d5e443`](https://github.com/epicparty/skills/commit/1d5e4432951c0f938d4a2b179e478c8c14e60def) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `catch-up`, `babysit`, `ship`, `orchestrate`, `router`, `to-pr`: a new skill catches you up on an old thread, adapted from Theo Browne's [tstack](https://github.com/t3dotgg/tstack). It reads the thread's PR and issue live, then follows a merged PR home (deploy, cleanup, thread settled), closes and cleans up work the default branch made moot, or brings the branch up to date and tells you in four lines what it is, where it's at, what's left and the next step. It never merges. `/ep-orchestrate` sends it to the threads its workers leave behind. `babysit` gains the **Who merges** setting: at **Me**, or for a run whose prompt says "full stop", it stops at a PR ready for you to merge, with auto-merge off. A PR you push back on becomes a draft until it is settled. Before a merge, `babysit` rebases a PR that is behind its base where its files changed there, and it never merges with `--admin`. `ship` waits with the harness's PR watcher, such as T3 Code's `watch_pull_request`, where there is one. `router` carries on through REST when GitHub's GraphQL rate limit is spent, and a title names the outcome, not the mechanism.

## 0.13.3

### Patch Changes

- [#60](https://github.com/epicparty/skills/pull/60) [`07bb12e`](https://github.com/epicparty/skills/commit/07bb12e10218dd92ce88513fa1343b4dea893a85) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `writing-for-agents`: the scan no longer reports a link's text, such as [`checkout.md`](../agents/checkout.md), as a bare file name or a path that does not resolve. The link check already checks its target.

## 0.13.2

### Patch Changes

- [#58](https://github.com/epicparty/skills/pull/58) [`a63a962`](https://github.com/epicparty/skills/commit/a63a962095f0d58960b5a3532ebd18b812afa13f) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `writing-for-agents`: the scan audits the docs a file names in a code span, not only in a link, and the docs those name in turn. It checks scripts and Vite+ `run.tasks` in the package that runs them, follows `--filter`, and says which package has a script. It lists paths outside the repository that are not on this machine, bare file names and partial paths with the one file they can mean, and skills whose `name` differs from their folder or link.

## 0.13.1

### Patch Changes

- [#56](https://github.com/epicparty/skills/pull/56) [`9cbab9f`](https://github.com/epicparty/skills/commit/9cbab9fc41826b13dbde6d0defc3def8077215fc) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `diagnose`: asks for several ranked hypotheses instead of three to five, and for one when the repro already points at a single cause.

- [#53](https://github.com/epicparty/skills/pull/53) [`fab3b9c`](https://github.com/epicparty/skills/commit/fab3b9c7fdd0a40b84b896add98192708e20d032) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `setup`: no longer compares the settings steps each skill carries; the pack's tests keep those copies identical before a release.

## 0.13.0

### Minor Changes

- [#40](https://github.com/epicparty/skills/pull/40) [`da1082a`](https://github.com/epicparty/skills/commit/da1082a593cb286806177f89d76690c1539c66e7) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `writing-for-agents`: audits a repository's agent files. `AUDIT.md` gives the steps: the repository's policy first, an inventory with which files Claude Code and Codex actually load, a facts check, provenance from `git log`, the pattern scan, contradictions, then a ranked report and a proposed diff applied only as the owner accepts it. `scripts/scan.mjs` does the mechanical half: sizes, the loading map, broken links and paths, missing scripts, boosters and bare prohibitions. `MODELS.md` holds what current models over-apply and who loads what, dated so it is re-checked. `SKILL.md` deletes a weak word instead of swapping in an intensifier, scopes each _never_ with its reason, and adds size limits, degrees of freedom, delegation, ownership and examples.

### Patch Changes

- [#45](https://github.com/epicparty/skills/pull/45) [`6ccdde0`](https://github.com/epicparty/skills/commit/6ccdde033f6adc128164f5c91ebb4c99ca06c75b) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `ship`, `to-pr`, `orchestrate`: why each board write happens when it does lives once, in `router`'s `BOARD.md` `## Rules`; the skills keep the write and point there.

- [#41](https://github.com/epicparty/skills/pull/41) [`f52616f`](https://github.com/epicparty/skills/commit/f52616f1dde22dcb4c11be26efa711e0ab1e6a44) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `architect`, `diagnose`, `grill`, `outdated`, `research`, `to-story`: intensifiers and standing subagent counts are rewritten for current models, which over-apply both. `grill` interviews until every branch of the design tree is settled or left open, and looks a fact up itself unless it means wide reading. `diagnose` spends most of the diagnosis on the loop and tries each way before concluding there is none. A story list covers the whole surface, one story per behaviour. `research` and `outdated` fan out only when the sources or the families call for it, and design-it-twice spawns two to four designs by the interface's reach. `outdated` marks its example report as illustrative, so its facts stay out of a real one.

- [#38](https://github.com/epicparty/skills/pull/38) [`0b996af`](https://github.com/epicparty/skills/commit/0b996af551892ca51e05755e57c2ca75c1be481a) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `architect`, `babysit`, `implement`, `orchestrate`, `release`, `router`, `to-story`: fixes from a prompt audit. `babysit` reaches `to-pr` by a relative link, which resolves once installed. `release` merges a release pull request with the flag the **Merge strategy** names. The board rules agree on the two Queued writes a skill makes: the return of a story whose worker died, and a story filed under **As you recommend**. `implement`'s TDD agrees with `SEAMS.md`: tests sit at a module's external seam, and an owned service across a network is tested through a port with an in-memory adapter. The seam vocabulary, with the words it replaces, lives only in `SEAMS.md`'s Glossary.

- [#42](https://github.com/epicparty/skills/pull/42) [`6314220`](https://github.com/epicparty/skills/commit/631422097eeca4f2198d070389f0812db13bb45d) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `architect`, `copy`, `implement`, `router`, `to-story`: every reference file over 100 lines opens with a contents list of its sections, so an agent that reads only the top still sees what the file holds and where.

- [#46](https://github.com/epicparty/skills/pull/46) [`7ac0b5e`](https://github.com/epicparty/skills/commit/7ac0b5e178baa6692e882536f30ecf13427177e3) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `babysit`: the merge gate's three bullets about the user's calls (open questions, calls filed elsewhere, a one-way door) are one rule: every call that is the user's has their answer before the merge.

- [#49](https://github.com/epicparty/skills/pull/49) [`9d8336c`](https://github.com/epicparty/skills/commit/9d8336c373a5e4d169db7031286b659db1de09ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `grill`, `implement`: each links the reference it uses straight from its own SKILL.md — `grill` the glossary format it writes in, `implement` the seam vocabulary — rather than through a file in between.

- [#43](https://github.com/epicparty/skills/pull/43) [`bded5d7`](https://github.com/epicparty/skills/commit/bded5d73423d9394433ed359d1985f9724d85820) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `router`: an open question is a call about *what* the work delivers. A call about *how* it is built, such as where code lives or which pattern it uses, is the agent's: the PR body records it under What to look at, and `/ep-babysit` no longer holds the merge on it.

- [#52](https://github.com/epicparty/skills/pull/52) [`4b58a46`](https://github.com/epicparty/skills/commit/4b58a464f1cff1d7d89541991841690179f8cbbd) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `babysit`, `ship`: a substantial change gets its external review requested without asking the user, within each reviewer's cap, from the first reviewer of the kind the setting lists. An unanswered question about an external review no longer stops a `ship` run.

- [#51](https://github.com/epicparty/skills/pull/51) [`4d9d885`](https://github.com/epicparty/skills/commit/4d9d885aa0941fb2f616aa69224401c9d755642b) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `orchestrate`, `ship`: under **In sequence**, a story that ends with items under **Your turn** no longer stops the run. Its worker posts them on the merged PR, the checkout switches back, the run takes the next story, and the coordinator acts on the user's answer when it comes.

- [#44](https://github.com/epicparty/skills/pull/44) [`e96236b`](https://github.com/epicparty/skills/commit/e96236bd5b70b40f92d9e48d9e1ff0dd7b9eec60) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `ship`: a sweep waiting on a check names a command that returns when it ends, and the clean-up at the end of a run is five numbered steps. `router`: one line at each stage boundary says what the stage produced and what runs next, and a plan already weighed is not weighed again.

- [#39](https://github.com/epicparty/skills/pull/39) [`3556229`](https://github.com/epicparty/skills/commit/355622942cca68777914ae2714101113bbc6f75a) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `code-review`, `grill`, `implement`, `router`, `to-story`: synced with mattpocock/skills `0cf239c`. A branch review now reads uncommitted work along with the commits (`git diff --merge-base`), and the sub-agents' reports have no word cap, so a large diff keeps every finding. `grill` asks a round only once the facts it waits on are back, and is done only with every fact looked up. `implement`'s TDD names **mock drift**. A handoff document is dated and warns its claims may have moved on. Glossary definitions bold the other terms they mention. The GitHub frontier is one `gh api` call.

- [#50](https://github.com/epicparty/skills/pull/50) [`dc3ac45`](https://github.com/epicparty/skills/commit/dc3ac451c80bb309053d14898ddca687faf181ee) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `router`, `babysit`, `diagnose`, `implement`, `orchestrate`, `recap`, `ship`, `to-pr`: the six terms every route uses move from the router's `## Vocabulary` to their own `VOCABULARY.md`, each opening with its definition and then what to do with it, and every mention in the other skills links to the term it means.

## 0.12.0

### Minor Changes

- [#36](https://github.com/epicparty/skills/pull/36) [`be32a8a`](https://github.com/epicparty/skills/commit/be32a8a5abf3176b5591c19118ced743fd56e13c) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `orchestrate`, `router`, `babysit`, `ship`, `implement`, `triage`, `recap`, `retro`: **Action:** `/ep-deliver` is now `/ep-orchestrate`. Run `npx @epicparty/skills update`: it installs `<prefix>-orchestrate` and removes `<prefix>-deliver`. Then replace `/<prefix>-deliver` with `/<prefix>-orchestrate` in your own docs, prompts and `/loop` commands. The coordinator and worker roles, the **Ready signal**, **Orchestration** and the other settings are unchanged, and they stay in `docs/agents/delivery.md`.

- [#36](https://github.com/epicparty/skills/pull/36) [`be32a8a`](https://github.com/epicparty/skills/commit/be32a8a5abf3176b5591c19118ced743fd56e13c) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `router`, `babysit`, `ship`, `to-pr`, `orchestrate`: a finding under **Found in passing** is settled before the merge. The user settles each one — fix it here, a follow-up PR, a story, or drop it — in one question that recommends a choice for each, and the merge gate holds until they answer. The answer **As you recommend** settles them all at once: the agent fixes on the branch what belongs there, groups related findings into one follow-up PR or one story, files each story and sets its **Ready signal**, and names them in its report so the `/ep-orchestrate` coordinator queues them. A new **Found in passing** setting gives that answer ahead of time, and the prompt that starts a run can override it, such as `/ep-orchestrate as you recommend`. Under **Ask me**, the default, a `/ep-orchestrate` worker asks on the PR and parks. A missing test, a second name or a copied check in code the branch wrote is now the change's own follow-through, which lands on the branch. `/ep-ship` merges only through `/ep-babysit`'s gate.

## 0.11.0

### Minor Changes

- [#33](https://github.com/epicparty/skills/pull/33) [`7ae96ef`](https://github.com/epicparty/skills/commit/7ae96ef377160ec1144b3439eb7c082f4bda3de7) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `ship`, `deliver`, `router`, `babysit`: a run ends only on an empty **Your turn**. Before any cleanup, `/ep-ship` writes the list its report closes with; every cleanup — switching back, deleting the branch, removing the checkout the session works in, settling its thread — waits until that list is empty. With items left, it keeps the checkout and the session, asks the user what to do with each, acts on the answers, and only then cleans up. "Nothing open for the user", in a setting or a launch prompt, means that empty list, not a clear merge gate. Under `/ep-deliver`, a worker with items left stops before any cleanup, posts them on the merged PR with the line `**A worker left this for you**`, and waits in its thread for the answers. The coordinator's table lists such stories under a new **Your turn** tail and relays answers left on the PR. Under **In sequence**, the run stops at a story with items left, unless you told it to carry on past them. A new `/ep-ship` setting, **Ignored items**, lists the recurring items you always ignore: they stay off **Your turn** and are named under **Details**, and never hold the end. Asked about a recurring item, you can answer **ignore it every time** to add it. A part of the story the work leaves out is now an **open question**, never **Found in passing**, and the merge gate moves it there.

- [#34](https://github.com/epicparty/skills/pull/34) [`5afc002`](https://github.com/epicparty/skills/commit/5afc0029bf2ae4d9d357bd65a60140f17f4a1801) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `recap`, `implement`, `diagnose`, `router`: a new skill that writes a one-page HTML recap of a branch — what it does, its picture, the stories and their tests, the calls made for you, where to look, what was left out — so you stay in the loop on work an agent builds. Opt-in through the new **Recap** setting, which also says where the pages go: the OS temporary directory by default, or a folder in the repo that git ignores. `implement` runs it as a new § 7, between the check and the proof, and `diagnose` after its fix; **Write it and wait** pauses for your go before the work is proven.

## 0.10.0

### Minor Changes

- [#31](https://github.com/epicparty/skills/pull/31) [`3c3440e`](https://github.com/epicparty/skills/commit/3c3440e0d4685689c36efbacc2d436a3fb826d87) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `router`, `babysit`, `to-pr`, `implement`: a call left to the user holds the merge. **Open question** now covers a call you left *to* the user, such as whether the work crosses a line the request drew, as well as one you made for them: every call put to the user about the work is one. **Found in passing** says what can wait until after the merge: a finding that would be its own story either way. The change's own follow-through, such as a list or a doc it leaves stale, lands as a commit, or is an open question where a line drawn around the work leaves it out. The merge gate reads **Found in passing** and the replies on the PR for any such call, moves it to an open question, and holds.

### Patch Changes

- [#30](https://github.com/epicparty/skills/pull/30) [`d391b57`](https://github.com/epicparty/skills/commit/d391b579dbf13d6e880eb0d5c0b919d12ace49d9) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `retro`: read only the transcript of each session named, never another project's logs unless the user asks.

## 0.9.0

### Minor Changes

- [#28](https://github.com/epicparty/skills/pull/28) [`8efa6d0`](https://github.com/epicparty/skills/commit/8efa6d06ecd5f2a1b89ada03e01cfee4a011d4ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `diagnose`: looks for a fix that already exists before writing one, and proves it red without and green with it; a regression bisects from the fix that shipped. A fix goes where the system first went wrong, not as a guard at the crash site, and a guard someone wrote is read in its commit before it is changed.

- [#28](https://github.com/epicparty/skills/pull/28) [`8efa6d0`](https://github.com/epicparty/skills/commit/8efa6d06ecd5f2a1b89ada03e01cfee4a011d4ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `grill`: a question that has to be seen can earn a throwaway prototype, on a `prototype/<slug>` branch that never merges, before its round.

- [#28](https://github.com/epicparty/skills/pull/28) [`8efa6d0`](https://github.com/epicparty/skills/commit/8efa6d06ecd5f2a1b89ada03e01cfee4a011d4ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `to-pr`, `implement`, `babysit`: the PR body shows the change's shape in the smallest picture that makes the point, proves a visible change before and after, and states its **Merge danger** — a one-way or two-way door, and the blast radius `code-review` named. `babysit` merges a one-way door only on the user's word, and under `deliver` holds it as a go/no-go.

- [#28](https://github.com/epicparty/skills/pull/28) [`8efa6d0`](https://github.com/epicparty/skills/commit/8efa6d06ecd5f2a1b89ada03e01cfee4a011d4ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `retro`: a new skill you type. It looks back over a session, or the stories a `deliver` run parked, finds the cause of each moment that went slow or wrong, and proposes each fix on the rung that holds it — a check before a rule, a rule before prose.

- [#28](https://github.com/epicparty/skills/pull/28) [`8efa6d0`](https://github.com/epicparty/skills/commit/8efa6d06ecd5f2a1b89ada03e01cfee4a011d4ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `router`: in a fork, the **GitHub Issues** answer names the repo that owns the work, and issues are filed there; the context decision is made at a stage boundary, in order — continue, clear, hand off, compact; `/ep handoff` offers to start the fresh agent itself; and `/ep-retro` has a route.

- [#28](https://github.com/epicparty/skills/pull/28) [`8efa6d0`](https://github.com/epicparty/skills/commit/8efa6d06ecd5f2a1b89ada03e01cfee4a011d4ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `triage`, `deliver`: triage reproduces a bug's claim where that is cheap, reads a bug filed after its fix shipped as a regression for `diagnose` rather than a duplicate to close, surfaces an earlier refusal with its reason (and offers to keep it as an ADR), resumes from an earlier triage note, posts needs-info as "established so far / still need from you", and marks every comment it posts. `deliver` no longer takes a triage note for a human's answer.

### Patch Changes

- [#28](https://github.com/epicparty/skills/pull/28) [`8efa6d0`](https://github.com/epicparty/skills/commit/8efa6d06ecd5f2a1b89ada03e01cfee4a011d4ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - The CLI's `check` parses every installed `SKILL.md` frontmatter as strict YAML, the way the `skills` installer does, so a description with an unquoted `: ` fails the check instead of being skipped at install without a word.

- [#28](https://github.com/epicparty/skills/pull/28) [`8efa6d0`](https://github.com/epicparty/skills/commit/8efa6d06ecd5f2a1b89ada03e01cfee4a011d4ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `implement`: two more test anti-patterns — an absence asserted with no sibling test where the thing happens, and an error matched by its message where callers branch on its type.

- [#28](https://github.com/epicparty/skills/pull/28) [`8efa6d0`](https://github.com/epicparty/skills/commit/8efa6d06ecd5f2a1b89ada03e01cfee4a011d4ad) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `to-story`: sub-issues and blocking edges use `gh issue create --parent/--blocked-by` and `gh issue edit --add-sub-issue/--add-blocked-by`, with the REST calls kept for an older `gh`.

## 0.8.0

### Minor Changes

- [#26](https://github.com/epicparty/skills/pull/26) [`fa28e9d`](https://github.com/epicparty/skills/commit/fa28e9d3c12195d16c94a6a43bc9a342b01a7ec6) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `router`, `ship`: the **Checkout** setting can name when a cleanup command runs without a choice, such as a worktree delete when nothing else is left for the user. `/ep-ship` runs that command last without asking when its conditions hold, also under `/ep-deliver`, where a checkout started for one story was always kept.

## 0.7.0

### Minor Changes

- [#24](https://github.com/epicparty/skills/pull/24) [`018c722`](https://github.com/epicparty/skills/commit/018c7225458ca3dc958221cea2fd0f3af2987df0) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `router`, `babysit`, `deliver`: a security gap reaches the user before the merge. A new **Security gap** term — a way past auth, a permission, a limit or a secret, or a check that lets one through, in a file the branch changes — always raises an open question, like a sibling. **Found in passing** now holds only what can wait until after the merge. The merge gate moves a security gap or a sibling filed under **Found in passing** to an open question and holds. Under `/ep-deliver`, a worker whose gate stops on an open question asks it on the PR with the `**A worker needs a decision**` line and parks.

## 0.6.0

### Minor Changes

- [#22](https://github.com/epicparty/skills/pull/22) [`e9c2620`](https://github.com/epicparty/skills/commit/e9c2620ed70185112d5ee4b6d1091fbc40ddd7eb) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `router`, `diagnose`: weigh every proposal before putting it to the user. A story, fix, guard or follow-up now comes with what it buys, what it costs, what it can break and a verdict, and an agent's own earlier plan or a hand-off's leftover work is weighed again before it acts. `diagnose`'s cheap-signal finding stays a line in the report when it costs more than the failure it catches.

## 0.5.0

### Minor Changes

- [#19](https://github.com/epicparty/skills/pull/19) [`28d665f`](https://github.com/epicparty/skills/commit/28d665f28b5fe48f010a5594988902409ec9ee8f) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `release`, `router`, `to-pr`, `ship`: releases are opt-in and cut when a batch is ready. A new **Releases** setting, **None** by default, describes how a project versions: Changesets, a commit-driven tool, or tags by hand. Its **Bump rules** define patch as a fix, minor as something new, and major as a change a project must act on; before 1.0.0 that is a minor whose entry starts with **Action:**. The new `/release` skill, which you type yourself, checks each pending change's bump, cuts the release on the head it checked, and follows it to its receipt, with staged versions approved oldest first. `to-pr` adds a changeset under **Changesets**, and `ship` says a merge waits for the next release. The pack's own `.changeset/README.md` and README `## Releasing` follow the same rules.

- [#16](https://github.com/epicparty/skills/pull/16) [`8069a4e`](https://github.com/epicparty/skills/commit/8069a4e8d3086fe8c9f4a173d64049c505a9046e) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `implement`, `to-story`, `to-pr`, `code-review`, `diagnose`, `writing-for-agents`: verify work on the user's surface and by measurement. `implement` gains § 7 **Prove it**: each numbered story is exercised where its user meets it, with evidence, and anything else is inconclusive, never a pass. A story's **Measure** line, new in `to-story`'s testing decisions, is proven by `VERIFY.md`'s hill climb: a frozen harness, alternating baseline runs and a noise floor, one change per round, a confirmed stop, and an explained number. Red tests are frozen, and a test's P score decides whether it is written. `to-pr` carries the proof into the PR body. `code-review`'s Spec axis flags code shaped around tests and names the change's blast radius. `diagnose` tests a failed fix's premise and names the signal that would have caught the bug. `writing-for-agents` encodes a repeated mistake on the highest rung that holds. Ideas adapted from Lauren Tan's pstack (MIT), credited in `UPSTREAM.md` and `NOTICE`.

### Patch Changes

- [#14](https://github.com/epicparty/skills/pull/14) [`1a88848`](https://github.com/epicparty/skills/commit/1a8884872de24dd6cba320d1bb1625088e32901f) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `implement`: `TDD.md` widens the tautological-test anti-pattern to any test that adds no verification: a constant string checked for substrings of itself, a function asserted to return its hardcoded value, a snapshot of internals, anything that passes when the behaviour is wrong. A pure constant or a logic-free mapping is used, not tested. Every test first answers "if I introduced a real bug in the logic, would this fail?", and a good test prefers the larger unit, covers edge cases and error paths, and fails when user-facing behaviour breaks.

## 0.4.0

### Minor Changes

- [#10](https://github.com/epicparty/skills/pull/10) [`563d160`](https://github.com/epicparty/skills/commit/563d16052a0e9abf71580bec426e3438be668c66) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `babysit`: the **External reviewers** setting has a third kind, **automatic**, for a bot that reviews every PR on its own, such as CodeRabbit or Copilot code review. Its row names the check or status its run shows on the head commit and the comment that re-requests it. Step 8 takes its review as the PR's external review on every PR, never asks about it, and re-requests it only when its run is missing on the head commit. The merge gate waits for its run to finish on the head SHA and for its findings to carry a disposition. Setup recommends the automatic kind for an installed bot that reviews PRs nobody asked it on. Normal and security reviewers keep their request-only rules.

### Patch Changes

- [#13](https://github.com/epicparty/skills/pull/13) [`891ba8b`](https://github.com/epicparty/skills/commit/891ba8b64c535aca4fc4a300ee2e4f1fd14ad46d) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `babysit`: an automatic reviewer is re-requested whenever the head commit has no review from it: its run missing, or ended skipped, rate limited or neutral, unless its row counts that skip as a review, such as "No files to review". The substantial-push rule applies only to normal and security reviewers. A re-request after a rate limit waits until the limit lifts. Each request counts against the row's cap, and with the cap spent and still no review, the gate holds the PR and the report says so.

## 0.3.0

Not published to npm: a release pull request overwritten just before its merge left out [#10](https://github.com/epicparty/skills/pull/10). These changes ship in 0.4.0.

### Minor Changes

- [#9](https://github.com/epicparty/skills/pull/9) [`8427b90`](https://github.com/epicparty/skills/commit/8427b9018388e7e682e03c97a3f597c9bdfeb796) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `deliver`, `implement`, `router`: a story is claimed with a claim comment that names the worker, read back so the first claim wins. Several workers on one login could all win a self-assignment or a Building status. A claim with no branch yet is returned to the queue only once its worker is gone, not while it sets up. A parked question counts as answered only by a person with write access who answers it, never a review bot. A parked story resumes at the stage its park comment records, on its own branch, instead of always at `to-pr`. `implement` builds work that has no issue without claiming or linking one. The **Tracker** setting records the board by its project number, and `BOARD.md`'s commands write to that board instead of the first one linked to the repo.

### Patch Changes

- [#9](https://github.com/epicparty/skills/pull/9) [`8427b90`](https://github.com/epicparty/skills/commit/8427b9018388e7e682e03c97a3f597c9bdfeb796) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `code-review`, `explore`, `to-story`: a review of one commit reads that commit (`git show`), a range reads its two endpoints, and working changes include untracked files. `explore` reads the issue the user named, with its comments, and `to-story` refines it instead of filing another. A split reads **Tracker** before publishing and only prints the stories under **None**, and its frontier also drops a child whose `## Blocked by` list names an open issue.

## 0.2.0

### Minor Changes

- [#7](https://github.com/epicparty/skills/pull/7) [`8451d47`](https://github.com/epicparty/skills/commit/8451d47727751b411204e16f4c54cefcccad28d8) Thanks [@narcisoaf](https://github.com/narcisoaf)! - `setup`: proposes every setting in one table instead of asking them one at a time. It reads the repo, `gh`, the CI workflows, `package.json` and the agent files first, then shows each setting with a recommended option, its follow-up filled in, and the reason, and asks one question: accept all, or name the rows to change (`3: None; skip 5`). Actions an answer brings, such as creating the missing labels, are rows of the same table, and nothing is written or created before the accept. README: a project whose formatter checks JSON excludes `epicparty-skills.json`, which `update` rewrites.

### Patch Changes

- [#5](https://github.com/epicparty/skills/pull/5) [`be70d21`](https://github.com/epicparty/skills/commit/be70d217b0c4e008894394a3a7b5890a553ea740) Thanks [@narcisoaf](https://github.com/narcisoaf)! - README: the `skills` CLI may move an existing `skills-lock.json` to its version 2 format and rehash every entry, so commit the change; and `/<prefix>`, `/<prefix>-setup`, `/<prefix>-deliver` and `/<prefix>-upgrade` are typed by you, since an agent can't start them.

## 0.1.1

### Patch Changes

- [#2](https://github.com/epicparty/skills/pull/2) [`ecc751e`](https://github.com/epicparty/skills/commit/ecc751efff699426560087d397849bb3e9023387) Thanks [@narcisoaf](https://github.com/narcisoaf)! - The CLI installs under a prefix that starts English words, such as `up`, `re`, `co` or `self`. The check after a build read "an up-to-date base" as a reference to a missing skill `up-to-date` and installed nothing; it now counts only the pack's own skill names as references. `check` with no `epicparty-skills.json` says so, and asks for `--prefix`.

## 0.1.0

### Minor Changes

- [`3ad7dcd`](https://github.com/epicparty/skills/commit/3ad7dcd17ea9a75d1814d8350d6d4e1ff7e75263) Thanks [@narcisoaf](https://github.com/narcisoaf)! - First release of the pack: 19 skills, from a request to a merged, deployed pull request, installed under each project's own prefix by the `@epicparty/skills` CLI. Every skill starts at 0.1.0.
