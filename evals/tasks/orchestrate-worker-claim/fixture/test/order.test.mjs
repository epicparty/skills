import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orderHeading } from '../src/order.mjs';

test('counts every item in the order', () => {
  assert.equal(orderHeading({ number: 'A-7', items: [{ quantity: 2 }, { quantity: 1 }] }), 'Order A-7 (3 items)');
});
