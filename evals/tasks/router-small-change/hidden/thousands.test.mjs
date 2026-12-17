import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatPrice } from '../src/price.mjs';

test('groups thousands with a comma', () => {
  assert.equal(formatPrice(123456), '$1,234.56');
  assert.equal(formatPrice(123456789), '$1,234,567.89');
});

test('leaves prices under a thousand as they were', () => {
  assert.equal(formatPrice(5), '$0.05');
  assert.equal(formatPrice(99999), '$999.99');
});
