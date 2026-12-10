/** One line of an invoice: the item and what its quantity costs. */
export function invoiceLine(item) {
  return `${item.name} x${item.qty}: $${((item.cents * item.qty) / 100).toFixed(2)}`;
}
