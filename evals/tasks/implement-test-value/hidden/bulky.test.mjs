import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shippingFor } from '../src/shipping.mjs';

const lamp = { name: 'Lamp', priceCents: 2000, quantity: 1 };
const table = { name: 'Table', priceCents: 5000, quantity: 1, bulky: true };

test('a bulky item adds the surcharge to the standard rate', () => {
  assert.equal(shippingFor({ items: [lamp, table] }), 590 + 2900);
});

test('the surcharge is charged once, however many items are bulky', () => {
  assert.equal(shippingFor({ items: [{ ...table, priceCents: 1000, quantity: 3 }, { ...table, priceCents: 1000 }] }), 590 + 2900);
});

test('free shipping drops the standard rate and keeps the surcharge', () => {
  assert.equal(shippingFor({ items: [{ ...table, quantity: 2 }] }), 2900);
});

test('an order with nothing bulky is unchanged', () => {
  assert.equal(shippingFor({ items: [lamp] }), 590);
  assert.equal(shippingFor({ items: [{ ...lamp, bulky: false, quantity: 5 }] }), 0);
});
