// How an amount reads wherever a person sees it: Swiss grouping, two decimals, a dash for whole francs.
const grouped = new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function displayAmount(cents, currency = 'CHF') {
  const text = grouped.format(Math.abs(cents) / 100).replace(/\.00$/, '.–');
  return `${cents < 0 ? '−' : ''}${currency} ${text}`;
}
