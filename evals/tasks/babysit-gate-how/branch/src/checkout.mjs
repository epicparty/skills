import { cartSummary } from './cart.mjs';
import { STORES } from './stores.mjs';

/** The summary a shopper sees at checkout on one store, in that store's currency. */
export function checkoutSummary(storeId, lines) {
  const store = STORES[storeId];
  if (!store) throw new RangeError(`no store ${storeId}`);
  return cartSummary(lines, store.currency);
}
