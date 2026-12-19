import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatPrice } from '../src/price.mjs';

test('prints dollars and cents', () => assert.equal(formatPrice(1250), '$12.50'));
