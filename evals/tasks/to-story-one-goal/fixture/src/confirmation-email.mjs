import { deliveryDate } from './delivery.mjs';

/** The email a shopper gets once an order is paid. */
export const confirmationEmail = (order) => ({
  subject: `Order ${order.number} is paid`,
  text: `Thank you. Your order arrives on ${deliveryDate(order)}.`,
});
