# Desk

How agents run and use this app. Read before using it. `/ev-verify` keeps it true.

## Run it

```json run
{
  "seed": "node apps/desk/scripts/seed.mjs",
  "serve": "node apps/desk/src/server.mjs",
  "env": { "PORT": "{port}", "SALES_FILE": "{run}/sales.json" }
}
```

- Data: the seed holds the sales of one day.

## Drive it

- Walk with curl: `curl -s <url>/`

## Features

| Feature | How to get there | What shows it works |
| --- | --- | --- |
| Close the day | `/` | The day's sales, and what the drawer should hold |
