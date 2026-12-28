# Scan an area, on request

<!-- upstream: mattpocock/skills skills/engineering/improve-codebase-architecture/SKILL.md -->

When the user asks for refactors rather than a design — "where should we deepen X", "review the architecture of Y" — scan **the area they name**. With no area named, ask for one — unless the whole codebase is small enough to read in one sitting: then scan it, and say so.

**Weight what changes.** Deepening pays off by making future changes easier, so walk back a good stretch of the area's history (`git log --oneline -- <area>`) for its **hot spots**, and let them pull your attention first.

Dispatch a subagent with a fresh context to walk the area — brief it with the area, both vocabularies and the questions below, and have it return candidates — or walk it yourself where subagents are unavailable. It notes where it feels **friction**:

- Understanding one concept means bouncing between many small modules.
- A module is **shallow** — its interface nearly as complex as its implementation.
- Pure functions were extracted for testability, but the real bugs hide in how they are called — no **locality**.
- Tightly coupled modules leak across their seams.
- Code is untested, or hard to test through its current interface.

Apply the deletion test to each suspect, and keep the ones where deletion would concentrate complexity. A bug the walk turns up goes under **Found in passing**, for [`/ep-diagnose`](../diagnose/SKILL.md). A scan that finds nothing worth deepening says so, and writes no report.

Report the candidates as one self-contained HTML file outside the checkout — `<dir>/architecture-review-<timestamp>.html`, where `<dir>` is the session's scratch directory where the harness names one, else `$TMPDIR`, `/tmp`, or `%TEMP%` on Windows. Open it where there is a desktop, and give the user the absolute path. [`HTML-REPORT.md`](./HTML-REPORT.md) has the scaffold, each card's fields, the diagram patterns and the tone. End with a **top recommendation**, propose no interfaces yet, and ask which candidate to explore.

The chosen candidate then runs [`SKILL.md`](./SKILL.md) § 1 to § 4 as a design. **A candidate the user rejects with a load-bearing reason** earns an ADR offer — _"Want me to record this as an ADR, so later reviews do not suggest it again?"_ — when a future reviewer would need that reason to avoid re-suggesting it.

Done when the report is open, every candidate has its card, and the user has the question.
