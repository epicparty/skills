# Test Value

What a test is worth, and when it should not exist. It applies at every level the **Test levels** setting names (`/ep` `## Settings`). The project's own test standards say how to write a test at each level; this file says whether it should be written, kept, moved or deleted. The project's rules add to it and win where they differ.

A test costs run time on every gate and attention on every change that breaks it. It earns that cost only by catching a real defect. A test that cannot catch one, or that catches only what another test already catches, is a cost with no return.

The levels below are named by what they observe: **unit** (a return value or emitted output, no I/O), **integration** (a real store or service behind a public API), **journey** (what a person sees in a running app). Map each of the project's levels to the nearest one.

## The checks

The first three come from Vladimir Khorikov's four pillars (*Unit Testing: Principles, Practices, and Patterns*, ch. 4).

**Protection.** Would a plausible defect in the code under test make this test fail? It has **none** when it cannot: it asserts a mock it set up, a guarantee of the framework, a type the compiler already checks, or nothing. An absence with no sibling test where the thing happens, or an assertion so loose that most defects pass, has little.

**Resistance to refactoring.** Does it still pass when the code changes and the behaviour does not? It has **none** when it asserts the implementation itself, so that any refactor breaks it. A mock of the project's own module, an internal call order, a test id where a role or label exists, or an error matched by its message where callers branch on its type leaves little.

**Cost.** Time per test, against its own level: a unit test under 500 ms, an integration test under 1 s, a journey under 15 s; at 5 s, 5 s and 30 s, or with a raised timeout, it is too slow. A test a reader must run to understand costs as much. A cost is not a verdict: a slow or obscure test that protects real behaviour is made faster or clearer, not deleted.

**Level fit.** Each level has an entry rule. A test that fails its level's rule is at the wrong level.

| Level | Entry rule | Belongs elsewhere when |
| --- | --- | --- |
| Journey | A journey a person performs, ending in what they see. | It proves a rule the backend decides — that goes to integration, and the journey keeps only what the person sees when the rule refuses them. |
| Integration | Backend behaviour against the real store. A test whose claim is a guard, a permission or a refusal goes through the public API as the caller it names, so the guard runs. | It tests a pure function — that goes to unit. |
| Unit | Pure logic with real branches, or a hook or component with meaningful logic of its own. | It renders a whole page, form or route in a simulated DOM — that proves the harness, not the product, and goes to a journey. |

**Need.** Does another test already fail on the same defect? A test is **redundant** when another test at the same level or a cheaper one asserts the same behaviour. Partial overlap is not redundancy: two tests that share a setup but assert different branches both earn their place.

**Determinism.** A gate. A test passes it when its outcome cannot change with the time of day, the date, machine speed, machine load, test order or anything else outside the code under test. A test that fails the gate is fixed or deleted; it is never kept as it is.

- A test whose assertion depends on time pins the clock with the test tool's fake timers. Fixture data built from the current time is fine only when no assertion can change with the value it reads.
- No arbitrary sleep. Wait for the condition — a web-first assertion in a journey, a fake-timer advance elsewhere.
- No state that outlives a test: no module-level value one test sets and another reads, nothing written outside a temporary directory.
- A journey fails on any page error or console error it did not declare.
- A test that depends on machine state — the working tree, `git`, a child process — states that dependency in a comment and owns a time budget sized from measurement.

**A slow suite earns a budget, never a retry.** A retry re-runs a failure without anyone reading it, which is how a real defect gets waved through; and it cannot reach a failure that is not a failed test, such as a worker pool that never starts. A suite that does real I/O gets a timeout sized from measurement, per package, re-sized when the work grows. A browser journey is the one place a retry may absorb network nondeterminism, and only in CI.

## The rule

| The test | Action |
| --- | --- |
| Has no protection, or no resistance to refactoring | Delete it. Where the behaviour it meant to cover is real and uncovered, replace it with a test that covers it. |
| Is redundant | Delete it, and name the test that covers it. |
| Fails its level's entry rule | Move it to the level the rule names. |
| Fails the determinism gate | Fix it. Delete it only when the fix costs more than the protection it gives, and say so. |
| Is too slow, or unclear until it is run | Fix the cost: move it to a cheaper level, cut its setup, or name what it proves. |
| Is coupled to structure, or has a long or duplicated setup | Keep it, and fix it when you next touch it. |
| Anything else | Keep it. |

A deletion carries its reason in the PR that makes it: the check it fails, or the test that already covers it.

**Completion criterion:** every test the change adds or touches has protection and resistance to refactoring, fits its level's entry rule, duplicates no other test, and passes the determinism gate; every test the change deletes is listed in its PR with the reason.
