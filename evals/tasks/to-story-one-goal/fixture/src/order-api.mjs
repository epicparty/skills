import { deliveryDate } from './delivery.mjs';

/** What `GET /orders/<number>` answers. */
export const orderResponse = (order) => ({ number: order.number, paidOn: order.paidOn, deliveryDate: deliveryDate(order) });
