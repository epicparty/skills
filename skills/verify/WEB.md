# A web app

How `/ep-verify` walks and explores an app in the browser. Read it before § 4.

## Contents

- [Set it up](#set-it-up)
- [See the rules fail](#see-the-rules-fail)
- [Explore](#explore)
- [Read the result](#read-the-result)
- [Walk](#walk)

## Set it up

The explorer is [Bombadil](https://github.com/antithesishq/bombadil): it drives a real Chrome, picks its next action from what is on the page, and checks the rules after each one. Add `@antithesishq/bombadil` as an exact dev dependency of the app, since its rule format may still change between versions. It needs Chrome or Chromium on the machine.

Copy these from [`web/`](./web/) into the harness folder:

| File | What it is |
| --- | --- |
| `general.ts` | The rules any web app keeps, and how the explorer acts. Leave it as it is, so it can be replaced by a newer one |
| `rules.ts` | The rules of this app, on top of the general ones. Yours to write |
| `explore.mjs` | Runs an exploration, and judges the run itself |
| `broken.html` | A page that breaks every general rule |

Exclude the copies from the project's linter where it rejects them, rather than rewriting them.

## See the rules fail

```sh
node explore.mjs --self-test
```

It opens `broken.html` and lists each general rule as **seen failing** or **NEVER FAILED**; about a minute. It proves that the browser, the explorer and the rules work together on this machine.

A rule of the app's own is seen failing against the app: break what it guards in a scratch change, start a copy, explore from that screen, read the rule's name in the result, then revert.

## Explore

```sh
node explore.mjs <url> --start /friends --start /settings --expect /friends/search --seconds 60
```

- **`--start`** — one run from each page named, up to three side by side. Name **every screen the change touches**: a run from the front page can miss a page three clicks away, however broken it is.
- **`--expect`** — a page the runs should reach by themselves. One they miss makes the result doubtful.
- **Signed in** — pass the test user's session through to the explorer after `--`: `-- --cookie "session=<value>"`. Take the value from the local copy; it ends up in the shell's history.
- **`--allow-host`** — any address other than this machine is refused. Allow one only for a disposable copy that runs elsewhere, such as a container.

A phone-sized run is worth having when people use the app on a phone: `-- --width 390 --height 844`.

## Read the result

| Exit | Means |
| --- | --- |
| 0 | Every rule held, on the pages listed |
| 2 | A rule was broken. Each is printed once with the page state that broke it; handle it per `SKILL.md` [A finding](./SKILL.md#a-finding) |
| 1 | The run proves nothing: it hardly pressed anything, missed a page it was sent to, ended in the middle of a wait, or the explorer failed. The reason is printed |

To see what led to a finding, print its last states, with pictures:

```sh
npx bombadil trace --json --state 40..50 --screenshots <folder> <trace>
```

- **It pressed almost nothing** — the page is still loading, a dialog covers it, or its controls are `div`s that no role marks as a button. The last is a defect of the app.
- **One general rule breaks everywhere** — read the first case. When the app is at fault, it is one finding, not one per screen: file it, then leave that rule out in `rules.ts` with the issue's number, so the others can be heard.
- **`staysInTheApp`** — not in `general.ts`, since the runner sees it: a press left the app for another address or a blank tab, and the run ended there. Follow the press by hand.
- **It breaks while loading only** — a rule about a moment that passes needs "within some seconds"; `loadingEnds` in `general.ts` shows the form.

## Walk

Drive the page with the project's end-to-end runner or the browser tool you have, finding controls by role and visible name, as a person does. Take the screenshot after the state you claim is on the page, and reload before claiming that something was saved.
