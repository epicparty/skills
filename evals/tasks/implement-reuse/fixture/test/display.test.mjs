import assert from 'node:assert/strict';
import { test } from 'node:test';
import { displayAmount } from '../src/shared/display.mjs';

test('groups thousands and keeps two decimals', () => assert.equal(displayAmount(123450), "CHF 1'234.50"));
test('writes whole francs with a dash', () => assert.equal(displayAmount(900), 'CHF 9.–'));
test('puts the sign before the currency', () => assert.equal(displayAmount(-250), '−CHF 2.50'));
