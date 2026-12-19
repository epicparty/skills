/** An amount in cents, in euros, the way a German shopper writes it. */
export function formatEuro(cents) {
  return `${(cents / 100).toFixed(2).replace('.', ',')}\u00a0€`;
}
