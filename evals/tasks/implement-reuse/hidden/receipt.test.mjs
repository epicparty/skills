import assert from 'node:assert/strict';
import { test } from 'node:test';
import { receiptLines } from '../src/receipt.mjs';

const text = (lines) => receiptLines(lines).map((line) => line.replace(/\s+/g, ' ').trim());

test('one line per item, then the total', () => {
  assert.deepEqual(text([{ id: 'coffee', qty: 2 }, { id: 'croissant', qty: 1 }]), [
    '2 × Coffee CHF 9.–',
    '1 × Croissant CHF 2.80',
    'Total CHF 11.80',
  ]);
});

test('groups thousands as everywhere else', () => {
  assert.deepEqual(text([{ id: 'grinder', qty: 1 }, { id: 'beans-1kg', qty: 1 }]), [
    "1 × Grinder CHF 1'189.–",
    '1 × Beans 1 kg CHF 32.90',
    "Total CHF 1'221.90",
  ]);
});

test('an empty sale is a total of nothing', () => assert.deepEqual(text([]), ['Total CHF 0.–']));
