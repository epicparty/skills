# Build the harness

<!-- upstream: backnotprop/pstack skills/create-verification-skill/SKILL.md -->

Once per app. In a monorepo, build the one the user named, or the one the change needs, and name the others as not covered.

## 1. Learn how the app runs

Read it from the repository first: the agent files, the package scripts, the CI workflow, the end-to-end setup. For each app, find:

- **Surface** — what its user touches: pages, a terminal, an API, a phone screen.
- **Build and run** — the command that builds what ships, and the one that serves it. Where a tool of the project owns this, such as one that gives each checkout its ports, that tool runs the app here too. Prefer the built app over the dev server: dev overlays and reloads hide faults and invent others.
- **Data** — where state lives, the user's home folder included, and how to fill a fresh copy: a seed, a fixture, a local backend that keeps what is written to it. A mock that forgets every write cannot show that saving works.
- **Outside services** — everything the app can reach that is real: mail, payments, push, third-party APIs, a shared database. Each needs a local stand-in, or to be switched off.
- **Sign-in** — a test user that exists only in the local data.
- **Shared code** — the packages it takes from this repository, and which other apps take them too.

Ask only what the repository leaves open, one question at a time, with your recommendation.

Done when each of the six has an answer from a named file or from the user.

## 2. Write how to run it

Create the app's file from the template in [`HARNESS.md`](./HARNESS.md) `## The project's file`, and write its run block to `## The run block`. Read both before the first line.

Done when, on this checkout: `start` prints a working address; `doctor` passes, then fails once the copy is stopped; two copies run side by side, each on its own data — or, where the project's tool runs one per checkout, a second `start` is refused; and no outside service answers a copy, or the app's option is **Walk** and its file names each one that does.

## 3. Map the features

Take the features from the routes, commands or screens in the code, then **use each one once in the running app** and write down what worked: a map written from the code alone sends the next agent to buttons that are not there.

Done when every row was driven in this session, or is marked **not driven** with the reason.

## 4. Set the rules

Two kinds, kept apart:

- **General rules** hold in any app: no screen stays blank, loading ends, there is always a way on, every control has a name, no raw `undefined` or `NaN` is shown. For a web app this skill brings them, per [`WEB.md`](./WEB.md), for an exploration and for a walk, and the file does not repeat them.
- **The app's own rules** come from something the project has written: a doc, a glossary entry, a story, an ADR. Write each as one sentence, with its source and how it shows on the page. A rule you only infer from the code, or would expect of such an app, is an **open question** for the user ([Vocabulary](../router/VOCABULARY.md)): written down as a rule, it would turn your guess into the product's behaviour.

State what the user sees, never how the code gets there. Three rules that matter beat twenty that restate the code.

Done when each rule of the app's own names its source, and each one without a source has been put to the user.

## 5. Explore, and doubt the result

Under **Walk and explore**, let the explorer use the app: [`WEB.md`](./WEB.md) for a web app. A clean run is worth something only when three things are shown:

1. **Every rule can fail.** The general ones on the page made to break them; each of the app's own against the app with that rule broken in a scratch change, which you then revert. A rule never seen failing proves nothing.
2. **The run did something.** It pressed and typed, and the app answered. An exploration whose actions never land ends as clean as a perfect app.
3. **You know where it looked.** The run lists the screens it reached. One it did not reach is unchecked, however long the run was.

Under **Walk**, the first still holds: see each of the app's own rules fail by hand. For a web app, look at every screen in the map for the general ones, per `WEB.md` [Walk](./WEB.md#walk).

Done when all three are shown, or under **Walk** the first, and every screen in the map was reached or is named as not explored.

## 6. Sort what it found, and record the harness

Handle each finding per [A finding](./SKILL.md#a-finding). The app's existing defects are reported, not fixed on this branch.

Then write the **App harness** setting, commit the app's file with it, and report: the file, the features mapped and those not driven, the rules with the ones seen failing, the screens not explored, the findings, and the open questions.

Done when the commit holds only documentation, and `start` works from a fresh checkout of it with its dependencies installed.
