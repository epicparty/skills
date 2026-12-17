const LOCALES = { EUR: 'de-DE', USD: 'en-US' };

/** An amount in cents, in the store's currency, the way its shoppers write it. */
export function formatMoney(cents, currency) {
  const locale = LOCALES[currency];
  if (!locale) throw new RangeError(`no format for ${currency}`);
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(cents / 100);
}
