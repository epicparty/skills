---
name: writing-for-agents
description: Writing and auditing documents agents read — skills, AGENTS.md, CLAUDE.md, and the docs they point to. Use when creating or editing one, or when auditing a repository's agent files for stale, contradictory, duplicated or no-op lines.
metadata:
  pack: epicparty/skills
  version: 0.3.3
---

# Writing for agents

<!-- upstream: mattpocock/skills skills/productivity/writing-for-agents/SKILL.md -->

Reference for writing any document an agent consumes: a skill, an `AGENTS.md` / `CLAUDE.md`, a doc reached by a pointer. The packaging differs; the writing does not: the same levers make each one predictable, since the agent takes the same _process_ every run rather than producing the same output.

When the document you're writing is a skill, read [`SKILL-MECHANICS.md`](SKILL-MECHANICS.md) for frontmatter, invocation choice, and router skills. What the current models over-apply, and which files each agent actually loads, is in [`MODELS.md`](MODELS.md): read it before you write a rule's wording. To audit a repository's agent files, follow [`AUDIT.md`](AUDIT.md).

## Context pointers

A **context pointer** is a reference held in the agent's context that names some out-of-context material and encodes the condition for reaching it. A skill's description is one; a line in `AGENTS.md` naming a doc is the same object. The pointer's _wording_, not its target, decides when the agent reaches the material, and how reliably. A must-have target behind a weakly worded pointer is a variance bug: sharpen the wording first, and inline the material only if sharpening fails.

A pointer does two jobs: state what the material is, and list the **branches** that should trigger reaching it (a branch is a distinct case the document handles, so different runs take different paths through it). Every word of an always-loaded pointer costs on every turn, so it earns even harder pruning than the body:

- **Front-load the leading word**: the pointer is where it does its triggering work.
- **One trigger per branch.** Synonyms that rename a single branch are one branch written twice; collapse them and keep only genuinely distinct branches.
- **Cut identity the body already carries.**

## The two loads

Every document and pointer you add spends one of two budgets: **context load**, on the agent's window — anything in context every turn, whether or not it fires — or **cognitive load**, on the human, who must know which documents exist and when to reach for each. A pointer costs its own line of context load; material with no pointer at all rides on the human. Spend cognitive load where human judgement matters, and remove it where it does not.

## Information hierarchy

A document holds **steps** (the ordered actions the agent performs) and **reference** (definitions, rules, facts consulted on demand). Each piece sits on one rung of the **information hierarchy**, by how soon the agent needs it: a step in the file, reference in the file — a flat set of peer rules is a fine arrangement, not a smell — or **disclosed reference** in another file, loaded only when its pointer fires. Push too little down and the top bloats; push too much and you hide what the agent needs.

**Degrees of freedom** set how exact a step is. Spell out the command only where the operation is fragile: a migration, a release, a destructive step, where one way is safe and the rest are not. Judgement work gets the goal, the context that bears on it and the completion criterion, and the agent picks the route. A recipe for judgement work is followed to the letter after it stops fitting.

**Progressive disclosure** is the move down the ladder. The test is branching: inline what every branch needs, and push behind a pointer what only some branches reach.

**Co-location**: keep a concept's definition, rules and caveats under one heading, so reading one part brings its neighbours with it. The test: the document reads like documentation written for the agent.

**Sprawl** is the failure mode here: a document simply too long, even when every line is live and unique. Attention thins across the excess, and every extra line is one more to keep relevant. The cure is the ladder: disclose reference behind pointers, and split by branch or sequence so each path carries only what it needs. Rough limits: an always-loaded `AGENTS.md` or `CLAUDE.md` about 200 lines, counting every file it `@imports`, since an import loads every turn too; a `SKILL.md` under 500 lines; reference one pointer deep from the file that names it; and a contents list at the top of any reference file over 100 lines, so a partial read still sees its shape.

## Steps and completion criteria

Every step ends on a **completion criterion**, the condition that tells the agent the work is done:

- **Clarity**: can the agent tell done from not-done? A vague bound ("understanding reached") invites **premature completion**, attention slipping to the steps still in view. **Sharpen the bound first.** Only when it is irreducibly fuzzy _and_ you observe the rush, hide the later steps behind a real context boundary: a hand-off or a subagent, not an inline call.
- **Demand**: how much it requires. "Every modified model accounted for" forces thorough work where "produce a change list" does not, and "every rule applied" binds flat reference the same way.

The strongest criteria are both checkable and exhaustive.

Three more levers sit beside the criterion:

- **Delegation**: name when a step goes to a subagent (independent work in parallel, or a read that must not be anchored on the main thread's) and what the brief carries. A standing "use subagents" line fires on work that needed none.
- **Ownership**: say whether the agent may change the code around its task, consolidate a second copy, or must stay inside the lines it was given. Left unsaid, the agent adds a parallel version beside the old one.
- **Examples**: one example is copied, down to its incidental details. Give two or three that differ in what may vary, and say what they have in common.

## When to split

Splitting one document into two spends one of the two loads, so split only when the cut earns it:

- **By sequence**: split a run of steps where the later ones tempt the agent to rush the one in front of it. Merging two sequences does the reverse.
- **By invocation**, skill-specific: see [`SKILL-MECHANICS.md`](SKILL-MECHANICS.md).

## Leading words

A **leading word** is a compact concept already in the model's pretraining that the agent thinks with while running the document (_lesson_, _fog of war_, _tracer bullets_). Repeated as a token, never as a sentence, it anchors a whole region of behaviour in the fewest tokens. Reach for an existing word before you coin one: a made-up word recruits no priors, and you pay for its definition. In a pointer, use the word your prompts, docs and codebase already share, and the agent reaches the material more reliably.

Hunt for restatements a leading word retires: "fast, deterministic, low-overhead" → _tight_; "a loop you believe in" → _red_, a fuzzy gate turned into an observable state. Keep the reason, though: when a phrase collapses into a leading word, the sentence that said _why_ stays, since the reason is what lets the agent apply the rule to a case it does not name.

**Negation** is the failure mode beside this lever: steering by prohibition drags the forbidden behaviour into context and makes it _more_ available, not less. _Don't think of an elephant_, and the elephant is all there is; the negation is a weak modifier the strongly-activated concept overruns, so the ban half-reads as an instruction to do the thing. Prompt the **positive**: state the target behaviour ("write one-line comments") so the banned one is never spoken. A prohibition earns its place only as a hard guardrail you cannot phrase positively; even then, pair it with the positive target so attention lands on what to do. Give every rule its reason, and write _never_ only around the case it guards ("never force-push a shared branch", not "never force-push"): an unscoped ban, or one in capitals, is applied to cases it was never meant for.

## Pruning

- Keep each meaning in a **single source of truth**: one authoritative place, so changing the behaviour is a one-place edit. **Duplication** (the same meaning in more than one place) costs maintenance and tokens, and inflates a meaning's prominence on the ladder past its real rank. (The accidental inverse of a leading word, which repeats a token on purpose, never the meaning.)
- The **environment** is a source of truth too (`package.json` scripts, config files, the directory layout, `--help` output), and a document that restates it is a **cache**: a copy of a lookup, earning its load only when the lookup is expensive. Cache what the agent cannot find by looking: the unwritten convention, the reason behind a choice, the gotcha no config confesses. Leave the one-file, one-command lookups to the environment, where they cannot go stale.
- Check every line for **relevance**: does it still bear on what the document does? A line loses relevance by never bearing on the task (mere exposition, or a branch that should be disclosed) or by going stale as the behaviour or world it describes changes. Shorter documents are easier to keep relevant. Without a pruning discipline the default fate is **sediment**: stale layers that settle because adding feels safe and removing feels risky, until you must core down through them to find what is still live.
- Hunt **no-ops** sentence by sentence: an instruction the model already obeys by default pays load to say nothing. The test (does it change behaviour versus the default?) is model-relative, not reader-relative: two people disagreeing about a no-op disagree about the default, and settle it by running the document, not by debate. When a sentence fails, delete the whole sentence rather than trim words from it. The test also grades leading words: a word too weak to beat the default (_be thorough_ when the agent is already thorough-ish) is a no-op. Delete it, and raise the bar where it binds: in the completion criterion's **Demand** ("every caller checked"), or in the effort the agent runs at. An intensifier (_relentless_, _CRITICAL_, _always_) makes a current model over-apply the rule to everything near it.

## Encode the lesson

<!-- upstream: backnotprop/pstack skills/correct/SKILL.md -->

A document is the weakest place to stop a mistake an agent keeps making: it is read, weighed against everything else in context, and sometimes lost. When the same mistake comes back, fix it on the highest rung that holds, and write prose last:

1. **The shape of the code** — an interface that cannot be called the wrong way.
2. **A type**, so the wrong call does not compile.
3. **A lint rule** whose error message names the fix.
4. **A test** that fails on the mistake — run once against the mistake, since a check never seen failing proves nothing.
5. **The document** — a line in `AGENTS.md` or a skill, for what no check can see.

Pair each rule with what enforces it. A rule a check could hold, held only by prose, is the next repeat.
