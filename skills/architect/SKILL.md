---
name: architect
description: Recommends how to architect a feature — where its seams go, which modules it extends or adds, how each is tested — or judges a design you bring. On request, scans a named area for modules worth deepening. Use when planning how something should be built, or when asked for an architecture review.
metadata:
  pack: epicparty/skills
  version: 0.1.1
---

# Architect

An architect's judgement on demand. Bring a feature, a brief, a story, or a design of your own, and get one **recommendation**: where the seams go, which modules the work extends or adds, what sits behind each seam, and how it is tested — with the alternatives weighed and the decisions only the user can make named as theirs.

It reads what the work touches, not the whole codebase. A scan for refactors happens only when it is asked for, over an area the user names: follow [`SCAN.md`](./SCAN.md).

Two vocabularies carry every recommendation:

- **The architecture's** — [`SEAMS.md`](../to-story/SEAMS.md): module, interface, depth, seam, adapter, leverage, locality, and its principles — the deletion test, "the interface is the test surface", "one adapter is a hypothetical seam, two are a real one". Use those terms exactly; its [Glossary](../to-story/SEAMS.md#glossary) lists the words each one replaces.
- **The domain's** — the glossary, which names the modules worth naming, and the ADRs and standards, which hold decisions this skill does not re-litigate. `/ep`'s [`DECISIONS.md`](../router/DECISIONS.md) says where they live.

## 1. Frame the question

Name what is being designed, in the glossary's words: the outcome, and — when the user brought one — the design under judgement. Then read what bounds it:

- **The work** — the `/ep-explore` brief, the issue and its comments, or the conversation. With no brief and code you have not read this session, run [`/ep-explore`](../explore/SKILL.md) first. When the request already names the design and the files it lands in, its locate step (§ 3) is enough.
- **The modules it touches** — each one's interface, its callers, and the tests at its seam today.
- **The rules in the area** — the ADRs and the project standards the agent files route those paths to. A project with none of these gets one line saying so.

Done when you can say, in one sentence each, what the work must do, which modules it lands in, and which rules bind it.

## 2. Weigh the options

Most features have two or three honest shapes. Lay them out side by side:

- **Extend or add.** Does the behaviour belong behind an existing module's interface, or does it earn a module of its own? Run the **deletion test** on any new module: if deleting it would only move complexity back into its callers, it earns its place; if the complexity would vanish, it is a pass-through.
- **The seam.** Where the feature is tested and swapped — the highest existing seam first, a new one only where something varies across it. Name each dependency's category from `SEAMS.md`, since that decides the adapters and how the seam is tested.
- **The interface.** What callers must know — every invariant, ordering and error mode, not only the signature. Where its shape is the open question — several callers, no obvious entry point — follow [`DESIGN-IT-TWICE.md`](./DESIGN-IT-TWICE.md).
- **The rules.** A shape that contradicts an ADR or a standard stays on the table only when the friction is real enough to reopen the rule, and the conflict is said out loud — _"contradicts ADR 0007, but worth reopening because…"_.

A design the user brought is one of the options, judged by the same tests. Say what holds in it, what to change and why, before offering another.

Done when every option names its modules, its seams and its cost, and each rejected one has the reason it lost.

## 3. Recommend

One recommendation, opinionated — the user wants a strong read, not a menu. Where parts of two options combine well, recommend the hybrid.

```md
## Architecture: {the feature}

**Your design:** {only when the user brought one: what holds, what to change, and why}

**Recommendation:** {one or two sentences: the shape}

| Module | Change | Interface | Seam and tests |
| --- | --- | --- | --- |
| {the glossary's name where it has one, else the code's} | extend / new / deepen | {what callers must know} | {seam, dependency category, adapters, the test level} |

**Why this shape:** {leverage and locality, in SEAMS.md terms}

**Rejected:** {each option and the reason it lost}

**Decisions for you:** {each call that is the user's to make, with the answer you recommend}

**Worth an ADR:** {a decision that passes DECISIONS.md's three-part test, or "none"}
```

Done when every module the work touches has a row, and every call that is the user's sits under **Decisions for you**.

## 4. Hand on

The recommendation is advice until the user takes it.

- **Decisions still open** — ask the items of **Decisions for you** one at a time, the way `/ep` `## Working rules` says, each with its recommendation first. [`/ep-grill`](../grill/SKILL.md) only when the user asks, or an answer opens decisions you could not list.
- **Agreed** — [`/ep-to-story`](../to-story/SKILL.md) writes the story with these seams, and names them as agreed. An issue that already exists takes them into its `## Implementation Decisions` and `## Testing Decisions`.
- **An ADR the user accepts** — written per `/ep`'s [`ADR-FORMAT.md`](../router/ADR-FORMAT.md): here, once the user accepts it.

Done when the user has answered **Decisions for you**, and taken the recommendation or changed it.
