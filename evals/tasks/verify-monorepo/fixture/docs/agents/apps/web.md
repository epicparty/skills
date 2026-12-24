# Shop

How agents run and use this app. Read before using it. `/ev-verify` keeps it true.

## Run it

```json run
{
  "serve": "node apps/web/src/server.mjs",
  "env": { "PORT": "{port}" }
}
```

- Data: the products are in the code.

## Drive it

- Walk with curl: `curl -s <url>/products/beans`

## Features

| Feature | How to get there | What shows it works |
| --- | --- | --- |
| Browse the products | `/` | Each product with its price |
| See a product | Shop → its name | Its description and its price |
