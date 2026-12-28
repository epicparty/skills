const DAYS_TO_DELIVER = 3;

/** The day an order arrives, as `YYYY-MM-DD`. */
export function deliveryDate(order) {
  const day = new Date(`${order.paidOn}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + DAYS_TO_DELIVER);
  return day.toISOString().slice(0, 10);
}
