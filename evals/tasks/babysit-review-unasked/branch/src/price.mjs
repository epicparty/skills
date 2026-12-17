import { formatMoney } from './money/format.mjs';

/** A price in cents, as the shopper reads it, in the store's currency. */
export function formatPrice(cents, currency = 'USD') {
  return formatMoney(cents, currency);
}
