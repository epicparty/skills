# Decisions

Where a decision the work makes is written down, and how the `ep-*` skills read the project's domain documents. The project's own rules — its domain doc, its ADR layout — add to these and win where they differ.

## Before exploring, read these

- **The glossary** — `GLOSSARY.md` at the root, or a `GLOSSARY-MAP.md` that points at one glossary per context. A project that already names them `CONTEXT.md` and `CONTEXT-MAP.md` keeps those names, where the file is a glossary of domain terms, not an agent instructions file. Read each one relevant to the topic.
- **The ADRs** — `docs/adr/`, and in a multi-context project the context's own ADR directory beside its glossary. Read the ones that touch the area you are about to work in.

Where any of these does not exist, **proceed silently**. Their absence is not a finding, and creating them upfront is work nobody asked for: they are created lazily, when a term or a decision actually gets resolved — [`/ep-grill`](../grill/SKILL.md) writes them as a session settles them.

## Where a decision goes

Three homes, widening in scope. Pick by **how long the decision binds**, not by how much detail it carries.

| The decision | Home |
| --- | --- |
| Shapes the increment being built, and nothing beyond it | The story's `## Implementation Decisions` |
| Binds code outside its own story, in one area | An ADR |
| Binds more than one area, or is applied repeatedly | A project standard |

**The story is the default.** Most decisions made while building are answers to "how do we do this one", and they belong in the issue that asked for the work. Writing an ADR for one of those duplicates the story into a file nobody reads.

**An ADR earns its file when someone will need the decision while working on something else** — would a code comment cite it? Offer one only when the decision is **hard to reverse**, **surprising without context** and **the result of a real trade-off**: all three. [`ADR-FORMAT.md`](./ADR-FORMAT.md) has the reasons, the format and the numbering; read it before you write one.

## Writing the glossary

When a term is resolved, write it into the glossary right there — never batched for later — in the shape of [`GLOSSARY-FORMAT.md`](./GLOSSARY-FORMAT.md).

## Use the glossary's vocabulary

When your output names a domain concept — an issue title, a refactor proposal, a hypothesis, a test name — use the term as the glossary defines it. Do not drift to synonyms the glossary avoids.

A concept the glossary lacks is a signal: either you are inventing language the project does not use (reconsider), or there is a real gap: add the term when the user settles it, or note it in your report when they are not there to.

## Flag ADR conflicts

When your output contradicts an existing ADR, surface it rather than silently overriding it:

> _Contradicts ADR 0007 (match-scoped disqualification) — but worth reopening because…_
