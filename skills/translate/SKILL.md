---
name: translate
description: Fills the missing translations of a project's message catalogs after extract. Use for missing i18n strings or an incomplete `.po` catalog.
metadata:
  pack: epicparty/skills
  version: 0.1.0
---

# Translate

Fill the missing translations in a project's `.po` message catalogs. Read the **Message catalogs** setting first ([Settings](#settings)): it holds the commands, where the catalogs are, the protected terms and what never to translate. Where the project has several apps, work on the ones the user named, and ask when none is named.

**Write only the `msgstr` values of target-language catalogs.** Extract generates the rest — `msgid`, `#:` references, flags, headers and the `.pot` templates — and overwrites an edit to it. The one exception is a fuzzy entry's flag and its `#|` lines (§ 3).

**Never write legal text**, or anything else the setting lists under never translate. A privacy policy or terms of service has legal effect in each language, so a named person reviews its translation. One of these strings in a catalog is a fault in the extract configuration: report it, leave that string alone, and go on with the rest.

## 1. Extract

Run the extract command for each app in scope, and read the count of missing strings per language, from its output or from the count command the setting names. The source language has none to fill. A task runner can interleave the output of several packages: match each table of counts to the package line above it, or run one package at a time.

Done when every catalog in scope has its missing count.

## 2. Find the gaps

Search for the empty entries and the fuzzy ones; a whole catalog is too large to read:

```sh
rg -n -B1 -A1 '^msgstr(\[\d+\])? ""$' <catalog>
rg -n '^#,.*fuzzy' <catalog>
```

The first hit is the file's header, and a `msgstr ""` with a quoted line under it is a long translation, not a gap. A **fuzzy** entry holds a guess that a compiler leaves out: it is a gap, although its `msgstr` has text. A fuzzy header and an obsolete entry (`#~`) are not.

Done when the empty entries, a plural entry counted once, match the missing count, and every fuzzy entry is listed. Where the count includes the fuzzy ones, add them.

## 3. Translate

- Read the protected terms first, and keep each one in its exact form.
- Keep every placeholder and tag as it is: `{0}`, `{name}`, `<0>…</0>`, `%s`, `%(name)s`.
- Write the plural forms the target language needs, not the ones the source has: every `msgstr[n]` of the header's `Plural-Forms`, or every category of an ICU plural, whose variable and syntax stay.
- Correct a fuzzy entry's `msgstr`, then remove its `fuzzy` flag and its `#|` lines.
- Take the tone and the terms from the entries already in that catalog.
- Where the source string is ambiguous — `Type`, `Order` — read the file its first `#:` line names before you choose a word.

Done when every gap has its translation, or a named reason it has none.

## 4. Prove it

Run extract again, then the compile command, in the form that fails on a missing string; where the project has none, run the empty search of § 2 again. Run the fuzzy search in every case, since a compile can pass one. Extract can bring new strings: translate those too.

Done when every target language in scope reports nothing missing and the catalogs compile, or each string still missing has a concrete blocker in the report. To ship the result, commit it on a branch (`/ep`'s [`GIT.md`](../router/GIT.md)): `/ep-to-pr` starts from one.

## Settings

This skill reads one **setting**, **Message catalogs**, before § 1.

1. **The settings home.** The `## Agent skills` block of the root `AGENTS.md` or `CLAUDE.md` names it. Neither file: ask which to create, `AGENTS.md` first. Not named: ask where, offering `docs/agents/<topic>.md` first (one `##` heading per setting, named as the setting; other headings are the project's own notes). Record the answer in that block, creating it when missing: `` `ep-*` settings: `docs/agents/<topic>.md`, one heading per setting. ``
2. **The setting.** Present there: use it, and ask nothing.
3. **Missing.** Ask its question below with the follow-up its option needs, recommended answer first. Write the answer at the settings home, say where it went, then continue.

### Message catalogs

Topic `translate`. Question: *How does the project extract and compile its message catalogs, where are they, and what must stay untranslated?*

| Option | Follow-up | Recommend when |
| --- | --- | --- |
| **These catalogs** | The extract command; the command that counts missing strings, where extract prints no count (`msgfmt --statistics -o /dev/null <catalog>`); the compile command, in the form that fails on a missing string where there is one; the glob of the catalogs, with the source language; the file that lists the protected terms; what is never translated, such as legal notices | The project has `.po` catalogs |
| **None** | — | The project has no `.po` catalogs. The skill then says so and stops |

Propose the facts from the code: the extract and compile scripts in `package.json`, the i18n configuration (`lingui.config.*`), the paths of the `.po` files, and the document the project's copy rules are in.
