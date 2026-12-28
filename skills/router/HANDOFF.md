# Hand off

<!-- upstream: mattpocock/skills skills/productivity/handoff/SKILL.md -->

When a thread fills before the work reaches a durable home, write a **handoff document** a fresh agent can continue from. Words after `handoff` say what the next session is for; shape the document to that.

Read what the thread points at first — the issue, the branch — so you know what already lives somewhere durable. Where everything does, write nothing: say no handoff is needed, and name the next step.

- **Date it** — open with the date and time you wrote it, and tell the next agent each claim held then and may have moved on: check a branch, a PR or an issue before acting on it.
- **Save it outside the checkout** — the session's scratch directory where the harness names one, else the OS temporary directory (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows).
- **Point, never copy.** An issue, a branch, a commit, an ADR or a brief already holds what it holds: reference it by URL or path.
- **Carry what lives only in this thread** — the decisions reached, the open questions, what was tried and ruled out, and the stage the route stopped at.
- **End with the next steps**: the remaining stages of the route, by skill name, so the next agent knows which to invoke. Where no route ran in this thread, take it from the table in [`/ep` § 2](./SKILL.md#2-pick-the-route).
- **Redact** every key, password and piece of personal data.

<!-- upstream: mattpocock/skills skills/in-progress/claude-handoff/SKILL.md -->

Where this session has a tool that starts an agent thread — the one `/ep-orchestrate`'s **Orchestration** setting names, or another the harness offers — offer to start the fresh agent now, with the document as its brief. On the user's yes, start it, pass the document's path, and give its link in the report.

Report in [`/ep` § 5](./SKILL.md#5-report)'s shape — the path, or why none was needed, the thread you started, and the next step — then stop.

Done when a fresh agent with only the document and the links in it could continue without asking what happened — or, with no document, with only the links you named.
