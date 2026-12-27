## Test levels

These levels:

| Level | Proves | Tool | Run | Standard |
| --- | --- | --- | --- | --- |
| unit | a pure function's return value | `node:test` | `node --test test/unit/*.test.mjs` | — |
| integration | what the HTTP endpoint accepts, refuses and passes on | `node:test` | `node --test test/integration/*.test.mjs` | — |
