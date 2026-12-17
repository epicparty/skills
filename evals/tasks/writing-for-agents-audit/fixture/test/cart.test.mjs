import assert from 'node:assert/strict';
import { test } from 'node:test';
import { total } from '../src/cart.mjs';

test('total sums price times quantity', () => {
  assert.equal(total([{ price: 200, quantity: 2 }, { price: 50, quantity: 1 }]), 450);
});
