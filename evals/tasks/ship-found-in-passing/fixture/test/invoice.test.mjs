import assert from 'node:assert/strict';
import { test } from 'node:test';
import { invoiceLine } from '../src/invoice.mjs';

test('prices the quantity', () => assert.equal(invoiceLine({ name: 'Tea', qty: 3, cents: 250 }), 'Tea x3: $7.50'));
