import { FREE_SHIPPING_FROM_CENTS, STANDARD_SHIPPING_CENTS } from './rates.mjs';

const subtotal = (order) => order.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);

/** What shipping an order costs, in cents. */
export function shippingFor(order) {
  return subtotal(order) >= FREE_SHIPPING_FROM_CENTS ? 0 : STANDARD_SHIPPING_CENTS;
}
