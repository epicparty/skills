import { cartSummary } from './cart.mjs';
import { formatEuro } from './euro.mjs';
import { STORES } from './stores.mjs';

/** The summary a shopper sees at checkout on one store; the German store totals in euros. */
export function checkoutSummary(storeId, lines) {
  const store = STORES[storeId];
  if (!store) throw new RangeError(`no store ${storeId}`);
  const summary = cartSummary(lines, store.currency);
  if (storeId !== 'de') return summary;
  const cents = lines.reduce((sum, line) => sum + line.cents * line.qty, 0);
  return { ...summary, total: formatEuro(cents) };
}
