---
"@epicparty/skills": minor
---

`orchestrate`, `router`, `babysit`, `ship`, `implement`, `triage`, `recap`, `retro`: **Action:** `/ep-deliver` is now `/ep-orchestrate`. Run `npx @epicparty/skills update`: it installs `<prefix>-orchestrate` and removes `<prefix>-deliver`. Then replace `/<prefix>-deliver` with `/<prefix>-orchestrate` in your own docs, prompts and `/loop` commands. The coordinator and worker roles, the **Ready signal**, **Orchestration** and the other settings are unchanged, and they stay in `docs/agents/delivery.md`.
