import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMoney } from '../src/money/format.mjs';

test('a German shopper reads euros', () => assert.equal(formatMoney(1250, 'EUR'), '12,50\u00a0€'));
test('a US shopper still reads dollars', () => assert.equal(formatMoney(123456, 'USD'), '$1,234.56'));
test('a currency with no locale of its own reads the US way', () => assert.equal(formatMoney(1250, 'GBP'), '£12.50'));
