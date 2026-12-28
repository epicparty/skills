/** The line a shopper sees above the order: its number and how many items it holds. */
export function orderHeading(order) {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return `Order ${order.number} (${count} items)`;
}
