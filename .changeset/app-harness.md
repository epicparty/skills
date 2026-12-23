---
"@epicparty/skills": minor
---

`verify`, `implement`, `router`: a new skill, `<prefix>-verify`, proves a change by using the running app, on a disposable copy, in every app the change reaches — in a monorepo, also the ones that only share the changed package. Your project gets one Markdown file per app, with how to run it, a map of its features and the rules that must always hold, and nothing else: the scripts stay in the skill. For a web app it also brings 13 ready rules and an explorer that presses its way through the app, and that says when a run proved nothing; the explorer is downloaded once per machine, about 50 MB, into your cache. It is opt-in, through the new **App harness** setting: with it unset, `<prefix>-implement` proves a story as before. Native apps can be walked, not explored yet.
