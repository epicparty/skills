---
"@epicparty/skills": minor
---

`babysit`, `implement`, `to-pr`: each commit is reviewed once. The pull request body has a new `## Review` line, with the head that the review read. `babysit` reviews only the commits after that head, and the whole diff when the line is missing. A rebase that changes no commit adds nothing to review, and the line on a pull request from a fork is not trusted. The merge gate still asks that every commit had its review, and the merge is pinned to the head that the gate judged.
