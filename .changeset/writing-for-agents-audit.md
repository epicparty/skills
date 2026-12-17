---
"@epicparty/skills": minor
---

`writing-for-agents`: audits a repository's agent files. `AUDIT.md` gives the steps: the repository's policy first, an inventory with which files Claude Code and Codex actually load, a facts check, provenance from `git log`, the pattern scan, contradictions, then a ranked report and a proposed diff applied only as the owner accepts it. `scripts/scan.mjs` does the mechanical half: sizes, the loading map, broken links and paths, missing scripts, boosters and bare prohibitions. `MODELS.md` holds what current models over-apply and who loads what, dated so it is re-checked. `SKILL.md` deletes a weak word instead of swapping in an intensifier, scopes each _never_ with its reason, and adds size limits, degrees of freedom, delegation, ownership and examples.
