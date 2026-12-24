import { formatMoney } from '../../../packages/money/format.mjs';

/** What the drawer should hold: the sum of the amounts as they were paid, so rounded one by one. */
export function drawerTotal(sales) {
  const paid = sales.map((sale) => Number(formatMoney(sale.cents).slice(4)));
  return Math.round(paid.reduce((sum, amount) => sum + amount, 0) * 100);
}
