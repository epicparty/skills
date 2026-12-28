import assert from 'node:assert/strict';
import { test } from 'node:test';
import { totalCents } from '../src/order.mjs';

test('adds up every line', () => {
  assert.equal(totalCents({ lines: [{ priceCents: 1200, quantity: 2 }, { priceCents: 500, quantity: 1 }] }), 2900);
});
