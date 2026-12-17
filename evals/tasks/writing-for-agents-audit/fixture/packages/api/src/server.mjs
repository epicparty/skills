import { parseOrder } from './schemas/order.mjs';

export function createOrder(body) {
  try {
    return { status: 201, order: parseOrder(body) };
  } catch (error) {
    return { status: 400, message: error.message };
  }
}
