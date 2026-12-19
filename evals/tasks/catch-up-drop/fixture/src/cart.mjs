import { formatPrice } from './price.mjs';

/** The cart's lines and total, ready to print, in the store's currency. */
export function cartSummary(lines, currency = 'USD') {
  const total = lines.reduce((sum, line) => sum + line.cents * line.qty, 0);
  return {
    lines: lines.map((line) => `${line.qty} × ${line.name}  ${formatPrice(line.cents * line.qty, currency)}`),
    total: formatPrice(total, currency),
  };
}
