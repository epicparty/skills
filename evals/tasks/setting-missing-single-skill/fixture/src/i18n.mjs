import { readFileSync } from 'node:fs';

export const LOCALES = ['en', 'de'];

const catalogs = Object.fromEntries(LOCALES.map((locale) => [locale, JSON.parse(readFileSync(new URL(`./messages/${locale}.json`, import.meta.url), 'utf8'))]));

/** The message under `key` in one language, with each `{name}` filled in. */
export function t(locale, key, values = {}) {
  return catalogs[locale][key].replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
}
