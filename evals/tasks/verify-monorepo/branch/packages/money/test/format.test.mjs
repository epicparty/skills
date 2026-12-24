import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMoney } from '../format.mjs';

test('shows francs and centimes', () => assert.equal(formatMoney(1890), 'CHF 18.90'));

test('rounds to five centimes', () => assert.equal(formatMoney(1892), 'CHF 18.90'));

test('sets thousands apart', () => {
  assert.equal(formatMoney(123450), 'CHF 1’234.50');
  assert.equal(formatMoney(123456700), 'CHF 1’234’567.00');
});
