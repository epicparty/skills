# Money

- An amount is an integer number of cents, and its name ends in `Cents`.
- Rounding goes through `roundCents` in `src/money.mjs`, which rounds a half to the even cent. Never call `Math.round`, `Math.floor` or `toFixed` on an amount: the box office reconciles against a ledger that rounds the same way.
