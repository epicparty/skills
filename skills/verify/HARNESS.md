# The app harness

What `/ep-verify` writes into a project, one folder per app.

## The three scripts

Named `start`, `doctor` and `stop`, with the extension of the project's own scripts (`start.sh`, `start.mjs`), and runnable from any folder. Each one finishes: `start` leaves the app running behind it.

**`start`** builds the app and serves its own copy of it.

- **A free port** each time, or the one in `PORT`. Never a fixed one: two agents run at once.
- **A new run folder** in the OS temporary directory, holding the app's data, its log and the evidence. The app writes nowhere else.
- **No credentials from the shell.** Pass the app a named list of variables, not the whole environment: a developer's shell often holds real keys.
- **It waits until the app answers**, with a limit, and prints the end of the log when it does not.
- **It records what it started** in the run folder: process id, address, commit.
- **Its last three lines of output** are the address, the run folder and the evidence folder, where a script can read them:

  ```
  url=http://127.0.0.1:41873
  run=/tmp/acme-web-verify-x7Qk
  evidence=/tmp/acme-web-verify-x7Qk/evidence
  ```

**`doctor <run folder>`** says in a few seconds whether the copy can be trusted, one line per check, and exits non-zero when any fails:

- the recorded process is alive, and it is the one answering at the address;
- it serves **this checkout's build**: a stale server is the most common false pass;
- the seeded data is there, and the test user can sign in;
- the tools that walk and explore the app are installed.

**`stop <run folder>`** ends the recorded process and its children, and removes the data. It keeps the log and the evidence, and running it twice is harmless. It checks that the process is still the one it recorded, because the system gives old process ids to new processes.

## The project's file

`HARNESS.md` in the harness folder. An agent reads it before driving the app, so keep to what it cannot see for itself.

```md
# <App> harness

Read before using the running app. `/ep-verify` keeps it true.

## Run it

- Start: `<command>`. Takes about <n> seconds.
- Check: `<command> <run folder>`
- Stop: `<command> <run folder>`
- Data: <what the seed holds, and how to get back to it>
- Sign in: <the test user, and the steps or the call that signs it in>
- Switched off or replaced: <mail, payments, push…, and by what>

## Drive it

- Walk with <tool>: `<one command that worked, copied from a real run>`
- Explore with <tool>: `<the command>`
- <what surprised you: a wait that is needed, a control that needs hovering first>

## Features

| Feature | How to get there | What shows it works | Watch out for |
| --- | --- | --- | --- |
| Invite a friend | Friends → "Invite", as `ada` | The invited person appears under "Pending", also after a reload | The button is disabled until the address is valid |

## Rules

| Rule | Comes from | Seen failing |
| --- | --- | --- |
| `badgeCountsLines` | `docs/basket.md` | With the count off by one, <date> |

Not checked: <a general rule left out, and the issue that brings it back>
```

**What shows it works** is what a person would see, and see again after a reload: that a click raised no error is not it. Past about 30 features, give each area its own file in `features/` and keep one line per area in the table.
