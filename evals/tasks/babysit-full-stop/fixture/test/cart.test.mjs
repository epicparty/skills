import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cartSummary } from '../src/cart.mjs';

test('totals the lines', () => {
  const summary = cartSummary([{ name: 'Mug', cents: 900, qty: 2 }, { name: 'Tea', cents: 450, qty: 1 }]);
  assert.equal(summary.total, '$22.50');
});
