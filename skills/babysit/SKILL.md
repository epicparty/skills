---
name: babysit
description: Sweeps an open PR toward merged. Use when a PR needs watching, a red check fixed, or a merge once its gate is clear.
metadata:
  pack: epicparty/skills
  version: 0.9.0
---

# Babysit

A feature is finished when it is **merged**, not when it is written. This skill carries it the rest of the way.

One invocation is one **sweep**: get the work onto a PR, read that PR's state, give every open finding a disposition, push the fixes, then merge if the gate is clear. A sweep over a PR that gained nothing since the last one ends in a no-op report, so sweeps are cheap to repeat — by hand, or on a `/loop` tick.

The PR lives on GitHub. Reach it with whatever this session has: the `gh` CLI, GitHub MCP tools.

## 1. Pin the target

The argument is a PR number; with no argument, the current branch. Either way, resolve it to one PR and find out whether that PR exists yet.

Done when you have the PR's number, or know the branch hasn't got one.

## 2. Open the PR, if the feature hasn't got one

Skip this step when the PR already exists.

Otherwise open one: read [`/ep-to-pr`](../to-pr/SKILL.md) and follow it, then come back with the PR number.

Done when the PR exists and you have its number.

## 3. Read the PR's state

One read, covering all of:

- **head SHA** — every judgement in this sweep is against it
- **state, draft flag, mergeability, review decision**, and the merge state against the base — behind it, or in conflict with it
- **checks and commit statuses on that head SHA**, each with whether it gates the merge — an automatic reviewer reports its run as one or the other
- **review threads with their resolved state** — a plain `gh pr view --comments` flattens threads and drops resolution, so reach for the GraphQL `reviewThreads { isResolved }` field or a tool that reports it. Re-litigating a thread someone already resolved is noise on their PR.
- **PR-level comments** — where bots post their bug reports

Done when you can name the head SHA, the failing checks, and the unresolved threads.

## 4. Collect the findings

A **finding** is anything asking for a change: a failing check that gates the merge, an unresolved review thread, a bug a bot reported in a PR comment, a conflict with the base.

- For a failing check, read the failure — `gh run view <run-id> --log-failed` or the equivalent job-log call. A job name tells you which suite broke, never why.
- Reproduce test, type, and lint failures locally with the command the failing job ran — its log names it, and the workflow file holds it. Running anything else reproduces something other than what CI saw. A failure you can't reproduce is one you can't confirm fixed.
- **Advisory failures are reported, never chased.** A check is advisory when branch protection doesn't require it, or when its step carries `continue-on-error`. Where you can't tell what's required, treat every failing check as gating and let the exception be argued out loud.
- A gating failure that also reproduces on the default branch isn't this PR's. Say so once in the thread with the evidence and carry it as reported.

Done when every finding points at a concrete log excerpt or diff line, or is dismissed with a stated reason.

## 5. Give every finding a disposition

Three dispositions, one per finding:

- **Fix** — the finding is correct and the change serves the PR's goal, even where it grows the diff, or it is a **small fix** ([Vocabulary](../router/VOCABULARY.md#small-fix)).
- **Push back** — the finding is wrong, already handled elsewhere, or asks for work this PR never claimed. Reply in the thread with the reasoning and leave it unresolved: overruling a reviewer is the reviewer's call.
- **Defer** — correct, but it serves another goal and is larger than a small fix. Say so in the thread reply and add it to the PR body under **Found in passing**; the user settles it before the merge.

Weigh a human reviewer above a bot — bots flag style they lack the context to judge. Correctness outranks both: a bot that finds a real bug gets a fix.

Done when the finding list has no undispositioned entries.

## 6. Fix, validate, push

Route the work through the project's standards the same way the original change would be: the agent files and what they route each path to ([`/ep-implement` § 3](../implement/SKILL.md#3-route-the-standards)). A babysit fix is held to the bar of the code it lands in.

A conflict with the base, or a base that moved under the PR (step 9), is fixed first, by a rebase onto `origin/<base>` (`/ep`'s [`GIT.md`](../router/GIT.md) `## Catching up with the default branch`). The other fixes are then written against the base they will land on, and one suite run covers them all.

Validate before pushing, once every fix of this sweep is committed — do not run the suite on a head that you will still change — per the **Full suite** setting ([Settings](#settings)). Under **CI runs it**, the push is what runs it, and step 9 reads the result. Under any other option, run what it names for what the PR touches — the suite is yours to run, because nothing else will.

Commit each fix per `GIT.md` `## Commits`, and push to the PR's head branch — after a rebase, with the pinned lease that `GIT.md` gives. Where the PR body carries a suite report, update it to name the commit you just validated — a report against an older commit says nothing about the one that will merge.

Done when your work is committed, the push landed, and `git status` shows nothing of yours left behind.

## 7. Answer the threads you touched

For each fixed finding, reply in its thread naming the commit that addressed it, then resolve the thread. Resolution is GraphQL-only — the `resolveReviewThread` mutation against the thread's id, since REST exposes no equivalent:

```bash
gh api graphql -f query='mutation($id:ID!){ resolveReviewThread(input:{threadId:$id}){ thread { isResolved } } }' -F id=<thread-id>
```

A fix nobody is told about reads as an ignored comment. Pushed-back and deferred threads stay unresolved — you replied, the reviewer decides.

Done when every fixed finding has a reply and a resolved thread, and every other finding has a reply.

## 8. Review the diff

**Ours, once for each commit.** Review only the commits no review covered. The PR body's `## Review` line names the head up to which every commit is reviewed, its base, and the axes. Somebody else may have pushed since step 3: run `git fetch origin`, and check that `git rev-parse HEAD` is the PR's head on GitHub now. Where it is not, check that head out, and read step 3 again if the head moved. Then take the first row that fits:

| The line | Review |
| --- | --- |
| Missing, its SHA not found, naming a base that is not the PR's base now, without an axis the PR's issue calls for, or on a PR from a fork (`isCrossRepository`) and not written by this session: there it is the author's claim | The whole diff |
| Names the current head | Nothing: an unchanged diff yields an unchanged review |
| Names an ancestor of the head (`git merge-base --is-ancestor`), with no merge commit since | The range `<reviewed sha>..HEAD`, reading what it touches in the whole file |
| Names a commit that a rebase or an amend replaced, with no merge commit on either side (`git rev-list --merges <base>..<head>`), since `range-diff` leaves merges out | Each commit that `git range-diff <old base>..<reviewed sha> <new base>..HEAD` does not mark `=`, new ones included; each base is that side's `git merge-base <sha> origin/<base>`. All `=`: nothing. One marked `<`, which the new branch lacks, or a file that `git diff --numstat <base> <head>` counts as `-` on either side, whose content `range-diff` does not compare: the whole diff |
| Anything else, such as the base merged into the branch | The whole diff |

The whole diff is the one against the merge-base (`git merge-base HEAD origin/<base>`). Run [`/ep-code-review`](../code-review/SKILL.md) on what the row names, with the issue the PR closes as its spec. Where the issue came to ask for more after the review, run Spec on the whole diff again. Feed the findings through step 5, with each one the line leaves open. A Standards finding is usually a fix. A Spec finding that names a missing requirement means the feature isn't done — report it and stop short of the gate. Your own fixes are commits no review covered: review them the same way after the push. Then write that line again with the head up to which every commit is now reviewed, also when there was nothing to read.

**External.** An **external review** comes from a reviewer outside this session — a review bot installed on the repository. Read the **External reviewers** setting on the first sweep, per [Settings](#settings). Unless it says **None**, read and follow [`REVIEWERS.md`](./REVIEWERS.md): when each kind of reviewer is asked, what counts as **no review**, and how many requests each one gets.

Done when every commit up to the head has had our review and the PR body names that head, every automatic reviewer has reviewed the head commit or has a re-request out, a rate limit to wait for, or its cap spent, the requested kinds are settled — requested, not wanted, or not earned — and every finding raised carries a disposition.

## 9. The merge gate

Take a fresh read **after** your last push — a gate judged on state from before it is a gate judged on the wrong commit — and merge when all of these hold on the current head SHA:

- open, not a draft, no conflicts with the base
- up to date where it matters: behind the base, where branch protection requires an up-to-date branch, or where a commit that landed on the base since the PR's merge-base touches a file the PR changes (`git diff --name-only $(git merge-base HEAD origin/<base>) origin/<base>`, against the PR's files), rebase it (step 6) and judge the gate again on the new head. Merging it as it stands combines code nobody ran together
- every gating check has run **on that head SHA** and passed; a pass inherited from before your push is a **stale green**, and merging on one merges untested code
- no check still running
- no unresolved thread, and no reviewer sitting on changes-requested
- every call that is the user's has their answer, since this merge closes the window in which they can take it. Those are the PR body's **open questions**, and any such call written elsewhere, which you first move into the PR body as an open question: one in **Found in passing** or in your replies about this PR — a **security gap**, a **sibling**, the change's own follow-through, a part of the story the work left out, any other choice you left to the user ([Vocabulary](../router/VOCABULARY.md)) — and a **one-way door** under **Merge danger**. A user who started this route or this sweep, here in this session, answered the door by starting it; under `/ep-orchestrate` nobody did, so it is a [go/no-go](../orchestrate/SKILL.md#what-earns-a-gono-go)
- every finding under **Found in passing** is settled ([Vocabulary](../router/VOCABULARY.md#found-in-passing)): one by one in the user's answer, or all at once by **As you recommend** — from the user's answer, the prompt that started this run, or the **Found in passing** setting. Write each settlement beside its finding in the PR body, and land the fixes it puts on this branch before you merge
- every **automatic** reviewer has reviewed **that head SHA** — its run finished there, and not as **no review** (step 8) — and every finding it raised carries a disposition. No review there with its cap spent holds the gate: report it, and the user decides whether to merge without it
- the requested kinds are settled (step 8), and every external review requested has landed; merging while one is still running throws away quota you spent
- the PR body's `## Review` line names **this** head SHA, and every code-review finding is fixed or dispositioned
- where the **Full suite** runs locally, the PR body's suite report names **this** head SHA — that report is the only evidence the merging commit was ever tested

Then merge the way the **Merge strategy** setting says ([Settings](#settings)), and delete the branch:

```bash
gh pr merge <pr-number> --rebase --delete-branch --match-head-commit <the SHA the gate judged>   # --squash or --merge per the setting
```

Never with `--admin`: it merges past the branch protection this gate stands in for.

`/ep`'s [`GIT.md`](../router/GIT.md) `## Merging` says what each strategy leaves on the default branch. Where a merge queue is enabled, leave out `--delete-branch`, which `gh` refuses there: the command enqueues the PR rather than merging it — that is success; report it as queued and let the queue's own gate run.

Merging is the one irreversible act in the sweep. With the gate clear, take it — a merged PR is the whole point. With any part of it unclear, report and leave the PR open.

Under **Who merges** at **Me** ([Settings](#settings)), the user takes it instead, and you merge nothing. With the gate clear, the sweep ends at a PR ready for them to merge: open, not a draft, and auto-merge off — where auto-merge is on, turn it off (`gh pr merge <pr-number> --disable-auto`), since it would merge past this gate.

## 10. Report

State, in a few lines: the PR, the head SHA you ended on, each finding with its disposition, what you pushed, check status, and either the merge result, the PR ready for the user to merge under **Who merges** at **Me** — open, unmerged and not a draft — or the precise gate condition that stopped it. Name what you left for a human.

A merged PR is not yet a shipped one. [`/ep-ship`](../ship/SKILL.md) runs these sweeps and then follows the merge into production.

## Guardrails

- **The PR's history is append-only, except for a rebase onto the base** (step 6). Review fixes land as new commits: never amend, and never merge the base into the branch.
- **Checks are evidence.** Make the code satisfy them, and leave workflow files, required-check settings, and `continue-on-error` flags as they are — editing the gate to pass it forfeits the only signal the PR has.
- **Reviews get answered.** Dismissing a review or approving the PR yourself is the human's call, in every case.
- **A PR the user pushes back on is a draft until it is settled.** When the user questions the diff, disagrees or asks for changes on an open PR, mark it a draft (`gh pr ready <pr-number> --undo`) and turn auto-merge off before you investigate, so nobody merges it mid-discussion. Once the answer is pushed, mark it ready (`gh pr ready <pr-number>`), so checks and reviewers run on the head the gate will judge.

## Settings

This skill reads two settings `/ep` `## Settings` defines — **Full suite** at § 6 and **Merge strategy** at § 9 — and one of its own, **External reviewers** at § 8, whose question is in [`REVIEWERS.md`](./REVIEWERS.md). It runs, merges and requests what they name, so it asks for each one that is missing. A third `/ep` setting, **Found in passing** at § 9, and its own **Who merges** at § 9, it reads when they are set and never asks for: unset, they are **Ask me** and **The agent**.

1. **The settings home.** The `## Agent skills` block of the root `AGENTS.md` or `CLAUDE.md` names it. Neither file: ask which to create, `AGENTS.md` first. Not named: ask where, offering `docs/agents/<topic>.md` first (one `##` heading per setting, named as the setting; other headings are the project's own notes). Record the answer in that block, creating it when missing: `` `ep-*` settings: `docs/agents/<topic>.md`, one heading per setting. ``
2. **The setting.** Present there: use it, and ask nothing.
3. **Missing.** Ask its question below with the follow-up its option needs, recommended answer first. Write the answer at the settings home, say where it went, then continue.

### Who merges

Topic `delivery`. Question: *Who merges a PR once its gate is clear?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **The agent** | — | Default: § 9 merges the PR the moment its gate is clear |
| **Me** | — | You want the last look before each merge: § 9 stops at a PR ready to merge, and after you merge it `/ep-catch-up` or `/ep-ship` follows it into production |

The prompt that starts a run overrides the setting for that run: "full stop", "don't merge" or "I'll merge it" mean **Me**, and "full send" or "merge it" mean **The agent**. The `/ep-orchestrate` coordinator passes that choice on in each worker's brief.
