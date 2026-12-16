export function parseOrder(input) {
  if (!input || !Array.isArray(input.items)) throw new Error('An order needs items.');
  return { items: input.items };
}
