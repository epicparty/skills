import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canAccept, createInvite } from '../src/invites.mjs';

test('a new invite can be accepted', () => {
  assert.equal(canAccept(createInvite('acme', { now: 0 })), true);
});
