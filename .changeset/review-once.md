---
"@epicparty/skills": minor
---

`babysit`, `implement`, `to-pr`: each commit is reviewed once. The pull request body has a new `## Review` line, with the head that the review read. `babysit` reviews only the commits after that head, and the whole diff when the line is missing. A rebase without a conflict adds nothing to review. The merge gate still asks that every commit had its review.
