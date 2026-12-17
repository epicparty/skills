import { formatPrice } from './price.mjs';

/** The cart's lines and total, ready to print. */
export function cartSummary(lines) {
  const total = lines.reduce((sum, line) => sum + line.cents * line.qty, 0);
  return {
    lines: lines.map((line) => `${line.qty} × ${line.name}  ${formatPrice(line.cents * line.qty)}`),
    total: formatPrice(total),
  };
}
