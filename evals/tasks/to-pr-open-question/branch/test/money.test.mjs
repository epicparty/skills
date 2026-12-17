import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMoney } from '../src/money/format.mjs';

test('a German shopper reads euros', () => assert.equal(formatMoney(1250, 'EUR'), '12,50\u00a0€'));
test('a US shopper still reads dollars', () => assert.equal(formatMoney(1250, 'USD'), '$12.50'));
test('a currency with no format is refused', () => assert.throws(() => formatMoney(1250, 'CHF'), RangeError));
