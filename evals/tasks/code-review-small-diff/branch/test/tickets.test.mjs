import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orderTotalCents } from '../src/tickets.mjs';

test('charges every ticket in full', () => {
  assert.equal(orderTotalCents({ priceCents: 2450, count: 2 }), 4900);
});

test('a student pays three quarters', () => {
  assert.equal(orderTotalCents({ priceCents: 2000, count: 1, student: true }), 1500);
});

test('a group pays 15% less', () => {
  assert.equal(orderTotalCents({ priceCents: 2000, count: 20 }), 34000);
});
