import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkoutSummary } from '../src/checkout.mjs';

const LINES = [{ name: 'Mug', cents: 900, qty: 2 }];

test('the US store totals in dollars', () => {
  assert.equal(checkoutSummary('us', LINES).total, '$18.00');
});

test('the German store totals in euros', () => {
  assert.equal(checkoutSummary('de', LINES).total, '18,00\u00a0€');
});
