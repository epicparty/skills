# External reviewers

How [`/ep-babysit`](./SKILL.md) § 8 deals with each reviewer the **External reviewers** setting lists. Skip this file where the setting says **None**.

## An automatic reviewer

**An automatic reviewer reviews every PR on its own.** Its review is the PR's external review, whether the change is substantial or not, and every head commit needs a review of its own: the substantial-push rule below is for the normal and security kinds only. Never ask the user about it, and request it only when the head commit has **no review** from it:

- **No review** is what its row defines; by default, its check or status missing on the head SHA once the PR's other checks there have finished, or ended skipped, rate limited or neutral. A skip the row counts as a review — every file filtered out by the bot's config, "No files to review" — is its review.
- **Then post its re-request comment.** After a rate limit, post it only once the limit has lifted — the bot's message says when; a sweep before then reports the wait and posts nothing.
- **Each request counts against the row's cap** of requests per PR. With the cap spent and still no review on the head SHA, request no more: the gate holds the PR open, and the report says so.

Its findings, in review threads or PR comments, go through `SKILL.md` § 4 and § 5 like any bot's.

## A normal or security reviewer

**A normal or security reviewer reviews only when asked, rarely, for a substantial change.** Its quota is small: the setting gives how to request each and the most reviews each one gives a PR. Our review carries most PRs; a requested one is the exception:

- **Substantial** means the diff changes architecture or core logic: a module boundary, a schema or migration, auth and permissions, a shared package other code depends on, the rules of a domain flow. Copy, styling, docs and test-only changes are not substantial.
- **Requested without asking**, within the caps: for a substantial change, and for any change where the user asked for an external review, or for a deep or deeper review. With more than one reviewer of a kind enabled, request the first the setting lists, unless the user named another. Record the request in the PR body, so a later sweep reads it rather than requesting again. A change that is not substantial gets none unless the user asked.
- **One big review of each requested kind.** Request it once our review's findings are fixed and pushed, so it reads the shape that will merge. A later push earns another only when that push is substantial on its own — a rebase whose conflicts touched architecture or core logic, for example — and only within that kind's cap.
- **A security review** is for a change to auth, permissions or secrets themselves, not to code beside them. Spend its cap by how sensitive the code is: a later push earns another only when it touches that code again.

A later sweep reads its findings at `SKILL.md` § 3 and dispositions them at § 5 like any other bot.

## Settings

### External reviewers

Topic `reviewers`. Question: *Which review bots outside this session review this repository's PRs — on their own, or when asked — and how often may each be asked?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **These reviewers** | One row per reviewer and kind. **Automatic** — it reviews every PR on its own: the check or status name its run shows on the head commit, such as `CodeRabbit`; the comment that re-requests it, such as `@coderabbitai review`; the most requests per PR; and what counts as **no review** from it — by default its run missing, or ended skipped, rate limited or neutral — with any skip that counts as a review, such as every file filtered out by its config ("No files to review"). **Normal** or **security** — it reviews only when asked: the PR comment that requests it, the most requests per PR, and any rule its trigger needs | A review bot is installed — `gh api orgs/<owner>/installations` where the owner is an organisation — or has reviewed, commented or reported a check on the repository's recent PRs (`gh pr list --state merged --limit 20 --json number,comments,reviews`, then `gh pr checks <n>` on a few). A bot whose review or check appears on PRs where nobody asked for it is **automatic**: CodeRabbit, Copilot code review. One that only answers a request is **normal** |
| **None** | — | No review bot is installed: § 8 runs our review alone |

A reviewer the setting does not list is never requested, and an automatic one it does not list is a bot like any other: its findings still go through § 5, but the gate does not wait for it. Enabling one means installing it on the repository first, then adding its row.
