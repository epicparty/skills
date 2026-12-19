import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkoutSummary } from '../src/checkout.mjs';

test('the US store totals in dollars', () => {
  assert.equal(checkoutSummary('us', [{ name: 'Mug', cents: 900, qty: 2 }]).total, '$18.00');
});
