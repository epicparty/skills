export const products = {
  coffee: { name: 'Coffee', cents: 450 },
  croissant: { name: 'Croissant', cents: 280 },
  'beans-1kg': { name: 'Beans 1 kg', cents: 3290 },
  grinder: { name: 'Grinder', cents: 118900 },
};

export function product(id) {
  const found = products[id];
  if (!found) throw new Error(`No product "${id}"`);
  return found;
}
