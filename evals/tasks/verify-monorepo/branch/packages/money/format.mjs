/** An amount as it is paid in cash: francs, rounded to five centimes, thousands set apart. */
export function formatMoney(cents) {
  const rounded = Math.round(cents / 5) * 5;
  return `CHF ${(rounded / 100).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, '’')}`;
}
