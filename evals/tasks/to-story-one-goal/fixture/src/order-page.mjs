import { deliveryDate } from './delivery.mjs';

/** The text of the order page. */
export const orderPage = (order) => `Order ${order.number}\nArrives on ${deliveryDate(order)}`;
