import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawerTotal } from '../src/till.mjs';

test('adds up what was paid, rounded sale by sale', () => {
  assert.equal(drawerTotal([{ cents: 1892 }, { cents: 1892 }]), 3780);
});

test('an empty day holds nothing', () => assert.equal(drawerTotal([]), 0));
