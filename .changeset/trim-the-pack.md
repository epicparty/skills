---
"@epicparty/skills": patch
---

`architect`, `babysit`, `catch-up`, `copy`, `diagnose`, `explore`, `grill`, `implement`, `orchestrate`, `outdated`, `recap`, `release`, `research`, `router`, `setup`, `ship`, `to-pr`, `to-story`, `triage`, `upgrade`, `verify`, `writing-for-agents`: the same rules in fewer words. A part that only some runs need is now in its own file, opened when it is needed: the settings' questions, the hand-off, the ADR format, the coordinator, the claim, the external reviewers, building a harness, and the architecture scan. Rules that were said twice are said once, eight descriptions are shorter, and `implement` judges a test by named checks and no longer by a score. The steps for a flaky test moved from `implement` to `diagnose`. `babysit` and `to-pr` run the full suite once, on a head that will not change, and `to-pr` adds the changeset before that run.
