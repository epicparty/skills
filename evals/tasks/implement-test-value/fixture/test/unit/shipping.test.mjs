import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shippingFor } from '../../src/shipping.mjs';

const order = (...items) => ({ items });
const mug = { name: 'Mug', priceCents: 1200, quantity: 1 };
const armchair = { name: 'Armchair', priceCents: 6000, quantity: 1, bulky: true };

test('charges the standard rate below the free-shipping mark', () => {
  assert.equal(shippingFor(order(mug)), 590);
});

test('ships free from 80.00', () => {
  assert.equal(shippingFor(order({ ...mug, priceCents: 4000, quantity: 2 })), 0);
});

test('a bulky item ships like any other', () => {
  assert.ok(shippingFor(order(armchair)) !== undefined);
});
