import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMoney } from '../format.mjs';

test('shows francs and centimes', () => assert.equal(formatMoney(1890), 'CHF 18.90'));

test('rounds to five centimes', () => assert.equal(formatMoney(1892), 'CHF 18.90'));
