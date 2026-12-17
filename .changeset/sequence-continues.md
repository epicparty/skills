---
"@epicparty/skills": patch
---

`orchestrate`, `ship`: under **In sequence**, a story that ends with items under **Your turn** no longer stops the run. Its worker posts them on the merged PR, the checkout switches back, the run takes the next story, and the coordinator acts on the user's answer when it comes.
