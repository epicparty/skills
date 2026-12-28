# Shared settings

**Contents:** [Settings](#settings): Tracker, Labels, Scopes, Merge strategy, Test levels, Full suite, Checkout, Found in passing, Releases

The settings more than one `ep-*` skill reads. [`/ep` `## Settings`](./SKILL.md#settings) has the steps that find one, and says who asks for one that is missing.

## Settings

### Tracker

Topic `issue-tracker`. Question: *Where does the project track its work, how does its writing refer to an issue, and does a board follow the work?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **GitHub Issues** | An issue prefix, optional — such as `EP-`, so issue 42 reads `EP-42` and `#42` is always a PR. Recommend one when the agent files or recent commit messages use it (`git log --oneline -200`); otherwise none, and issues read `#<n>`. Then the board, optional — a GitHub Project linked to the repo, by its number, with its status name for each [stage](./BOARD.md#stages) and the automations it runs (add on create, done on close, review on a linked PR). Recommend it when the repo links one open project | `gh repo view` finds the repo |
| **Another tracker** | How to create, read with comments, search, comment on, label and close an issue there, and how a PR names the issue it closes. The issue key it numbers by, such as `ENG-` in Linear or `PROJ-` in Jira, where it has one. Its board, where the work moves through one: its status name for each [stage](./BOARD.md#stages), and how to read and set one | The work lives anywhere else |
| **None** | — | `gh repo view` fails, the user names no other tracker, and the request names no issue. A request that names one means the tracker exists: ask where it lives |

With **Another tracker**, every step that names a `gh issue` command does the same thing the way this setting describes.

<!-- upstream: mattpocock/skills skills/engineering/setup-matt-pocock-skills/issue-tracker-github.md -->

**A fork files where you say.** In a fork, `gh` can resolve issues to the upstream parent rather than the fork. When `gh repo view --json nameWithOwner,isFork,parent` reports a fork, the **GitHub Issues** answer names the repo that owns the work, as `owner/name`, and every `gh issue` command passes `-R <owner/name>`. Before the first issue a skill files in a fork, check that the repo `gh` resolves is that one.

With a board, [`BOARD.md`](./BOARD.md) is how the skills keep it. Without one, they skip every board step.

With **None**, the project tracks no issues, and nobody asks again. A skill that looks an issue up searches nothing and says no tracker was searched, even where `gh repo view` finds a repo. The skills skip every label and board step. **Labels** is never asked, and neither are `/ep-orchestrate`'s settings, because it does not run. A skill whose job is an issue says in its own steps what it does instead: `/ep-to-story` prints the story, and a route through `/ep-triage` skips it and builds from the printed story.

### Labels

Topic `issue-tracker`. Question: *Which labels mark an issue's state, and which axes classify it?*

The skills name labels by **role**: triage (not yet evaluated), info (waiting on the reporter), discovery (a decision is unmade), ready for an agent, ready for a human, won't fix, and epic. An **axis** is a family of labels every issue carries one of — a type, a priority, a product.

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **The defaults** | — | The tracker uses none of these yet. Roles are `needs-triage`, `needs-info`, `needs-grilling`, `ready-for-agent`, `ready-for-human`, `wontfix` and `epic`; there are no axes. |
| **A document** | The file and heading that map the roles and define the axes | The agent files or a tracker document already do |
| **This mapping** | Each role's label, and each axis with its values | The tracker has labels that no document holds |
| **None** | — | The tracker has no labels: the skills skip labelling, and an issue's state lives where the **Tracker** setting says |

**Once answered**, compare the labels the answer names with the ones the tracker has. On GitHub, list the missing ones and ask whether to create them now; on yes, `gh label create` each. On another tracker, name the missing ones and ask the user how they want them made. A skill that later finds a label missing names it in its report, and never creates it.

### Scopes

Topic `naming`. Question: *Which scopes name a piece of work — the product or layer, and the area inside it?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **A document** | The file and heading that hold the vocabulary | The agent files or a commit standard already fix one |
| **This list** | The scopes, one per line | The project uses scopes that no document holds |
| **None** | — | One product, no areas: commit scopes are absent or free |

A document keeps the vocabulary in one place: the setting points at it rather than copying it.

### Merge strategy

Topic `git`. Question: *How does a PR merge into the default branch?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **Rebase** | — | The repository allows only rebase merges (`gh repo view --json rebaseMergeAllowed,squashMergeAllowed,mergeCommitAllowed`) |
| **Squash** | — | It allows only squash merges |
| **Merge commit** | — | It allows only merge commits |

Where the repository allows several, recommend the one its recent history shows (`git log --oneline -30 origin/<default>`). [`GIT.md`](./GIT.md) `## Merging` says what each one means for commits and PR bodies.

### Test levels

Topic `testing`. Question: *Which levels does the project test at, and what does each one prove?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **These levels** | One row per level: its name, what it proves, its tool, its run command, and the standard that governs it | Always: propose the rows from the test tools in `package.json` and their configs, the test scripts, and any testing standard the agent files route to |

The "proves" column decides the level, so write it as a kind of behaviour — "a pure function", "a journey across the UI" — never as a tool.

### Full suite

Topic `validation`. Question: *Which suite proves a branch before it merges, and who runs it?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **CI runs it** | — | The PR's required checks run the whole suite on every push (`gh api repos/{owner}/{repo}/branches/<default>/protection`, and the workflows they name) |
| **A document** | The file and heading that say what to run, by what the change touches | The agent files already say what runs before a push |
| **This table** | One row per kind of change — a package, a layer, root files — and the commands it runs, in order | The checks run locally, and no document holds them |
| **One command** | The command, such as `pnpm test:all` | One script runs everything |

This is the one run that proves the branch, on its head commit before the PR. **Scoped check** (`/ep-implement`) is the faster run while building, and **Full gate** (`/ep-upgrade`) covers every package at once.

Under **CI runs it**, the suite's evidence is the required checks passing on the PR's head commit. Under any other option, the skill runs the suite on the head commit itself, and the PR body carries a **suite report** — the commands, the commit SHA and the result — because nothing else proves that commit was tested.

### Checkout

Topic `checkout`. Question: *Which kinds of checkout does the work happen in, and how is each one set up and cleaned up?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **This checkout** | — | The project is worked in one clone that switches branches in place (`git worktree list` shows one) |
| **These kinds** | One row per kind: how to recognise it (a path, a directory name), its setup command, and its cleanup once the work merged — switch back to the default branch, or commands, whether the user chooses among them, and when a command runs without a choice. Then which kind a worker started in parallel gets (`/ep-orchestrate`) | The project works in worktrees, numbered clones, or a tool that prepares them |

Under **This checkout**, setup is a fresh branch off the default branch, and cleanup switches back to the default branch, pulls it, and deletes the merged branch locally and remotely.

### Found in passing

Topic `delivery`. Question: *Who settles the findings under Found in passing before the merge?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **Ask me** | — | Default: you settle the findings in one question before each merge. Under `/ep-orchestrate`, the worker asks it on the PR and parks |
| **As you recommend** | — | You trust the agent's calls on findings, and want `/ep-orchestrate` to ship without a stop for them |

The prompt that starts a run overrides the setting for that run, such as `/ep-orchestrate as you recommend`. The `/ep-orchestrate` coordinator passes that choice on in each worker's brief. A skill reads this setting when it is set and never asks for it: unset, it is **Ask me**.

### Releases

Topic `release`. Question: *Does the project version what it ships, and how is a release cut and confirmed?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **None** | — | Nothing is versioned: a merge is the release, as for a product deployed on merge. No `.changeset/`, no release tool or workflow, no version tags |
| **Changesets** | Which changes add a changeset; the release workflow and its release pull request; what publishing does — `npm publish`, a staged publish approved with 2FA, a deploy — and its receipt, such as `npm view <package> version`; the project's own bump rules, where it has them | `.changeset/config.json` exists |
| **Commit-driven** | The tool — release-please, semantic-release — the commit types that bump, how a release is cut, what publishing does and its receipt | The tool's config or workflow exists |
| **Tags by hand** | Where the version is bumped, the tag format, what publishes on a tag, and its receipt | Version tags exist (`git tag --list 'v*'`) and no tool cuts them |

A release is the user's call, made when a batch of changes is ready: [`/ep-release`](../release/SKILL.md) cuts one when they ask, never after every merge.

**Bump rules**, unless the setting names the project's own. Ask what a project using the release experiences:

| Bump | When | For example |
| --- | --- | --- |
| `patch` | Nothing new to learn: a fix that makes a thing do what it already said, clearer wording, a step tightened inside its stated purpose | A check that misread valid input; a race in a claim that promised to be exclusive |
| `minor` | Something new: a capability, a command, a step, a setting or an option, or behaviour a user would notice | A new verification step; a new kind of reviewer |
| `major` | A project must act: a renamed or removed command or setting, a moved file, a changed default that breaks an existing setup. Before 1.0.0 it is a `minor` whose entry starts with **Action:** and says what to do | A renamed setting; a settings file that moved |

The highest bump in a release sets its version.
