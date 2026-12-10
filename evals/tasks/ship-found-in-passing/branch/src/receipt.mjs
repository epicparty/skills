import { formatPrice } from './price.mjs';

/** What an order costs, in cents. */
export function receiptTotal(items) {
  return items.reduce((sum, item) => sum + item.cents * item.qty, 0);
}

/** The lines of a printed receipt: one per item, then the total. */
export function receiptLines(items) {
  return [
    ...items.map((item) => `${item.qty} x ${item.name}  ${formatPrice(item.cents * item.qty)}`),
    `Total  ${formatPrice(receiptTotal(items))}`,
  ];
}
