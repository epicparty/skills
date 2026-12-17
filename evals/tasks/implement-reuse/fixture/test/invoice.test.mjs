import assert from 'node:assert/strict';
import { test } from 'node:test';
import { invoiceTotal, lineTotal } from '../src/invoice.mjs';

test('a line costs the price times the quantity', () => assert.equal(lineTotal({ id: 'coffee', qty: 2 }), 900));
test('the invoice total adds every line', () =>
  assert.equal(invoiceTotal([{ id: 'coffee', qty: 2 }, { id: 'grinder', qty: 1 }]), "Total due: CHF 1'198.–"));
