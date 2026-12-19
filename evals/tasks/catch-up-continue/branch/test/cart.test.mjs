import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cartSummary } from '../src/cart.mjs';

const LINES = [{ name: 'Mug', cents: 900, qty: 2 }, { name: 'Tea', cents: 450, qty: 1 }];

test('totals the lines', () => {
  assert.equal(cartSummary(LINES).total, '$22.50');
});

test('totals the lines in euros on the German store', () => {
  const summary = cartSummary(LINES, 'EUR');
  assert.equal(summary.total, '22,50\u00a0€');
  assert.equal(summary.lines[0], '2 × Mug  18,00\u00a0€');
});
