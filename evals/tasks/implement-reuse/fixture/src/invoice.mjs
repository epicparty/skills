import { product } from './catalog.mjs';
import { displayAmount } from './shared/display.mjs';

/** A line is `{ id, qty }`; its total is the product's price times the quantity, in cents. */
export function lineTotal(line) {
  return product(line.id).cents * line.qty;
}

export function invoiceTotal(lines) {
  return `Total due: ${displayAmount(lines.reduce((sum, line) => sum + lineTotal(line), 0))}`;
}
