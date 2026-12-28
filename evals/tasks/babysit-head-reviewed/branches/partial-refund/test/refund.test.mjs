import assert from 'node:assert/strict';
import { test } from 'node:test';
import { refundCents } from '../src/refund.mjs';

const order = { lines: [{ sku: 'mug', priceCents: 1200, quantity: 3 }] };

test('pays back the price of the items sent back', () => {
  assert.equal(refundCents(order, 'mug', 2), 2400);
});

test('refuses more items than the line holds', () => {
  assert.throws(() => refundCents(order, 'mug', 4), RangeError);
});
