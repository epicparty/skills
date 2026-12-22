---
"@epicparty/skills": minor
---

`verify`, `implement`, `router`: a new skill, `<prefix>-verify`, builds an app harness in your project and proves changes by using the running app. The harness is three scripts that give an agent its own copy of the app, a map of its features, and rules that must always hold. For a web app it brings 13 ready rules and an explorer that presses its way through the app, and that says when a run proved nothing. It is opt-in, through the new **App harness** setting: with it unset, `<prefix>-implement` proves a story as before. Native apps can be walked, not explored yet.
