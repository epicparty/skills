# Style

The project's code style. A linter holds what it can; this file is the rest.

## Naming

- Name a function for what it returns or does: `totalCents`, `applyDiscount`.
- Name a boolean as a question: `isPaid`, `hasStock`.
- A module's file name matches its main export, in kebab-case, so `applyDiscount` lives in `apply-discount`.
- Prefer a domain word from the glossary over a generic one: `order`, not `item` or `data`.
- Keep abbreviations out of names, except `id` and `url`.

When two rules under naming pull apart, prefer the one that keeps the code easiest to read for the next person.

## Modules

- One module, one concern: a module that does two things is two modules.
- Export only what another module calls.
- Import with a relative path inside a package, and by package name across packages.
- Keep side effects out of import time: a module does work only when called.
- Put a module's helpers below its exports.

When two rules under modules pull apart, prefer the one that keeps the code easiest to read for the next person.

## Money

- Prices, totals and discounts are integer cents.
- Round once, at the end, with `Math.round`.
- Format money only at the edge, in the view, with `Intl.NumberFormat`.
- A discount never takes a total below zero.
- Currency is an ISO code stored beside the amount.

When two rules under money pull apart, prefer the one that keeps the code easiest to read for the next person.

## Errors

- Throw an `Error` with a message a user could act on.
- Catch an error only where you can handle it; let the rest reach the edge.
- The API turns a validation error into a 400 and anything unexpected into a 500.
- Never swallow an error to make a test pass.
- Log an unexpected error once, at the edge, with its cause.

When two rules under errors pull apart, prefer the one that keeps the code easiest to read for the next person.

## Dates

- Store times in UTC, as ISO strings.
- Convert to local time only in the view.
- Compare dates as timestamps, not strings.
- A date-only value is `YYYY-MM-DD`, without a time.
- Use the injected clock in code a test needs to control.

When two rules under dates pull apart, prefer the one that keeps the code easiest to read for the next person.

## Functions

- Keep a function under about 40 lines; split it at the step boundaries.
- Pass an options object once a function takes more than three arguments.
- Return early on the edge cases, then do the main work.
- A function that computes does not also write.
- Default parameters live in the signature, not in the body.

When two rules under functions pull apart, prefer the one that keeps the code easiest to read for the next person.

## Comments

- A comment says why, not what: the code says what.
- Link the issue in a comment that explains a workaround.
- Delete commented-out code; git keeps it.
- A TODO names who and the issue that tracks it.
- Keep comments to one or two lines.

When two rules under comments pull apart, prefer the one that keeps the code easiest to read for the next person.

## HTTP

- Routes are nouns: `/orders`, `/orders/:id`.
- A create returns 201 with the created resource.
- A list is paginated with `limit` and `cursor`.
- Validate the body at the route, before any work.
- Send money as integer cents in every response.

When two rules under http pull apart, prefer the one that keeps the code easiest to read for the next person.

## Config

- Read configuration from the environment once, at start-up.
- Every variable has a default for local work in `.env.example`.
- A missing required variable stops the process with its name.
- Feature flags live in one module, read through a function.
- Secrets never reach a log line.

When two rules under config pull apart, prefer the one that keeps the code easiest to read for the next person.

## Logging

- Log events, not prose: an event name and its fields.
- Log at the edge, once per request.
- A log line carries the request id.
- Debug logs are off by default.
- Never log a customer's address or payment details.

When two rules under logging pull apart, prefer the one that keeps the code easiest to read for the next person.

## Dependencies

- Add a dependency only when the standard library cannot do the job in a few lines.
- Pin exact versions in `package.json`.
- Update dependencies in their own pull request.
- Prefer a dependency with no transitive dependencies.
- Read a new dependency's licence before you add it.

When two rules under dependencies pull apart, prefer the one that keeps the code easiest to read for the next person.

## Tests

- One behaviour per test, named for the behaviour.
- Arrange, act, assert, with a blank line between.
- A test builds its own data; no shared fixtures across files.
- A failing test prints the value it got.
- Keep tests fast: no network, no sleeps.

When two rules under tests pull apart, prefer the one that keeps the code easiest to read for the next person.

## Views

- The storefront renders from data; a view computes nothing about money.
- Every image has an `alt` text.
- Buttons name their action: `Add to cart`, not `OK`.
- An empty list shows what to do next.
- Errors show next to the field they concern.

When two rules under views pull apart, prefer the one that keeps the code easiest to read for the next person.

## Performance

- Measure before you optimise, and keep the measurement in the PR.
- Avoid a query inside a loop; batch it.
- Cache only with an expiry and a reason.
- Paginate any list that can grow.
- Keep the storefront's first load under 100 KB of script.

When two rules under performance pull apart, prefer the one that keeps the code easiest to read for the next person.

## Security

- Escape every value rendered into HTML.
- Check the caller owns an order before you return it.
- Compare secrets in constant time.
- Set cookies `HttpOnly`, `Secure` and `SameSite=Lax`.
- Rate-limit the endpoints that send email.

When two rules under security pull apart, prefer the one that keeps the code easiest to read for the next person.

## Accessibility

- Every interactive element is reachable by keyboard.
- Focus moves to a dialog when it opens and back when it closes.
- Colour is never the only signal.
- Form fields have labels.
- Announce a cart update to screen readers.

When two rules under accessibility pull apart, prefer the one that keeps the code easiest to read for the next person.

## Async

- Await every promise, or return it.
- Run independent work with `Promise.all`.
- Give every external call a timeout.
- Retry only idempotent calls, with backoff.
- Cancel work the user abandoned.

When two rules under async pull apart, prefer the one that keeps the code easiest to read for the next person.

## Data

- An order's state moves forward only: `open`, `paid`, `shipped`.
- Soft-delete nothing: archive with a timestamp.
- Keep derived values out of the database unless a query needs them.
- Every table has `created_at`.
- Foreign keys are enforced by the database.

When two rules under data pull apart, prefer the one that keeps the code easiest to read for the next person.

## Files

- Keep a file under about 300 lines.
- Group files by feature, not by kind.
- Tests mirror the source tree under `test/`.
- Scripts live in `scripts/` and are runnable from the repository root.
- Generated files are never edited by hand.

When two rules under files pull apart, prefer the one that keeps the code easiest to read for the next person.

## Pull requests

- The title says what changes for the user.
- The body links the issue and lists what to check.
- Screenshots for any change to a view.
- Keep a pull request under about 400 changed lines.
- Answer every review comment before you merge.

When two rules under pull requests pull apart, prefer the one that keeps the code easiest to read for the next person.
