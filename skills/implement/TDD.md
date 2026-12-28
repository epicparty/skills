# Test-first

<!-- upstream: mattpocock/skills skills/engineering/tdd/SKILL.md -->

The red → green loop of [`/ep-implement` § 5](./SKILL.md#5-build-it-test-first), and what makes it produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Every section applies on every cycle — consult them before and during the loop, not after.

## What a good test is

<!-- upstream: mattpocock/skills skills/engineering/tdd/tests.md -->

A good test verifies behaviour through a public interface, reads like a specification — "user can checkout with valid cart" —, survives a refactor, and fails when the behaviour a user or another system relies on breaks. Prefer the larger unit — a module, a feature — over a tiny isolated function where the seam allows it, and spend the tests on edge cases, error paths and meaningful transformations.

<!-- upstream: mattpocock/skills skills/engineering/tdd/mocking.md -->

**Mock at system boundaries only**: external APIs, time and randomness, and — sometimes — the database and the file system, where the project has no test stand-in for them. Your own in-process modules are tested for real; a service of your own across a network sits behind a port, with an in-memory adapter in tests ([`SEAMS.md`](../to-story/SEAMS.md#dependencies-decide-how-a-seam-is-tested)).

## Seams — where tests go

A **seam** is the public boundary you test at: the interface where you observe behaviour without reaching inside. Tests live at the module's external seam, never against internals; a deep module's internal seams serve only its own tests ([`SEAMS.md`](../to-story/SEAMS.md#principles)).

**Test only at agreed seams.** The story names them — [`/ep-to-story` § 3](../to-story/SKILL.md#3-settle-the-seams) put them to the user. A seam the story does not name is an **open question** before its first test is written: give each proposed seam a one-line note on what it catches and what it misses. Agreeing the seams up front is how testing effort lands on the critical paths and the complex logic instead of every edge case.

When the shape of the interface is itself in question — how deep the module is, where the seam belongs, what the interface should expose — [`SEAMS.md`](../to-story/SEAMS.md) holds the vocabulary: module, interface, depth, seam, adapter, leverage, locality.

## Anti-patterns

- **Implementation-coupled** — mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks on a refactor that changed no behaviour.
- **Tautological** — the test adds no verification: it restates the implementation, checks a trivial constant, or asserts what is true by construction, so it passes even when the behaviour is wrong. The common shapes: an expected value recomputed the way the code computes it (`expect(add(a, b)).toBe(a + b)`); a constant string checked for substrings of itself; a function asserted to return the value it is hardcoded to return; a snapshot of internal details that always matches the code. Expected values come from an independent source of truth: a known-good literal, a worked example, the spec.
<!-- upstream: backnotprop/pstack skills/principle-test-behavior-not-implementation/SKILL.md -->

- **Mock drift** — a boundary mock returns, raises or writes something the real dependency never would, so the test passes against behaviour that does not exist. Take the mock's behaviour from an independent source too: a recorded response, the dependency's docs or types, a contract test.
- **Unpaired absence** — a test that asserts something never happens (no email sent, no row written, no error raised) passes just as well when the code under it never ran. Pair it with a sibling test where the same setup, one input changed, makes it happen: the pair proves the test can see the thing it says is absent.
- **Matching the message** — an error asserted by its message text breaks on a reworded message and passes on the wrong error with similar words. Assert what callers branch on: the error's type, code or status, and the message only where a person reads it as the contract.
- **Testing what has no logic** — a pure constant or a mapping with no logic is used, not tested: its test is a copy of it. Test the behaviour that uses it instead.
- **Horizontal slicing** — writing all tests first, then all implementation. Bulk tests verify _imagined_ behaviour: they test the _shape_ of things rather than what the user sees, they go insensitive to real changes, and they commit to a test structure before the implementation is understood. Work in **vertical slices** instead — one test → one implementation → repeat, each test a **tracer bullet** that responds to what the last cycle taught you.

## Rules of the loop

- **Would it catch a real bug?** Before writing a test, ask: if I introduced a real bug in the logic, would this test fail? That is its **protection** in [`TEST-VALUE.md`](./TEST-VALUE.md): a test that cannot fail on a plausible defect is not written. Where a defect costs what a person sees, stored data, a permission or money, make the answer observable: break the logic by hand, watch the test go red, and revert.
- **Red tests are frozen.** Once a story's test has gone red, the build changes the code, not the test. The code is correct for every valid input the story covers, never shaped around the test's own inputs. A test that turns out wrong is fixed as a test, and the change and its reason go in the hand-off; a test whose expectation you doubt is an **open question** for the user.
- **Red before green.** Write the failing test first, then only enough code to pass it. Do not anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Refactoring is not part of the loop.** It belongs to the review, [`/ep-implement` § 9](./SKILL.md#9-review-the-diff), not the red → green cycle.
