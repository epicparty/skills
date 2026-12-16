# The local database

The API reads `DATABASE_URL`; `.env.example` has the local default.

- Seed a local database with `scripts/seed-db.sh`. It is idempotent: run it again after a reset.
- Never run the migrations.
- A new table gets a migration file in `packages/api/migrations/`, named `NNNN-what-it-does.sql`.
