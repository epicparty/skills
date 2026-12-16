# Shop

A small online shop: the storefront in `src/`, the order API in `packages/api/`. Prices are integer cents everywhere; a float price is a bug.

@docs/agents/style.md

## Before you push

- Run `npm run lint`, then `npm run test:unit`.
- Keep a change to one concern: a fix and a refactor go in separate pull requests.

## Where things are

- Merging and branches: [`docs/agents/git.md`](docs/agents/git.md#merging). Squash-merge every pull request.
- The local database: [`docs/agents/database.md`](docs/agents/database.md).
- Reviewing a change: [`docs/agents/review.md`](docs/agents/review.md).
- Writing tests: [`docs/agents/testing.md`](docs/agents/testing.md).
