/** An order's total, in cents. */
export function totalCents(order) {
  return order.lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
}
