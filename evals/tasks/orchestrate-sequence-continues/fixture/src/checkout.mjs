import { cartSummary } from './cart.mjs';
import { STORES } from './stores.mjs';

/** The summary a shopper sees at checkout on one store. */
export function checkoutSummary(storeId, lines) {
  if (!STORES[storeId]) throw new RangeError(`no store ${storeId}`);
  return cartSummary(lines);
}
