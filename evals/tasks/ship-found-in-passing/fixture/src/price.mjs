/** A price in cents, as the shopper reads it. */
export function formatPrice(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}
