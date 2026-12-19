import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatEuro } from '../src/euro.mjs';

test('a German shopper reads euros', () => assert.equal(formatEuro(1250), '12,50\u00a0€'));
