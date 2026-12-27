/** What we pay back for some of the items on one line of an order, in cents. */
export function refundCents(order, sku, quantity) {
  const line = order.lines.find((candidate) => candidate.sku === sku);
  if (!line) throw new RangeError(`the order holds no ${sku}`);
  if (quantity > line.quantity) throw new RangeError(`the order holds only ${line.quantity} of ${sku}`);
  return line.priceCents * quantity;
}

/** The order after a refund: the line remembers how many of its items came back. */
export function withRefund(order, sku, quantity) {
  const amountCents = refundCents(order, sku, quantity);
  const lines = order.lines.map((line) => (line.sku === sku ? { ...line, refunded: (line.refunded ?? 0) + quantity } : line));
  return { ...order, lines, refundedCents: (order.refundedCents ?? 0) + amountCents };
}
