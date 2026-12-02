import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY } from '../src/clock.mjs';
import { canAccept, createInvite } from '../src/invites.mjs';

test('a new invite can be accepted', () => {
  assert.equal(canAccept(createInvite('acme', { now: 0 }), { now: 0 }), true);
});

test('an invite stops working once its time is up', () => {
  const invite = createInvite('acme', { now: 0 });
  assert.equal(canAccept(invite, { now: 7 * DAY - 1 }), true);
  assert.equal(canAccept(invite, { now: 7 * DAY }), false);
});

test('the admin chooses how many days an invite lasts', () => {
  const invite = createInvite('acme', { now: 0, ttlDays: 2 });
  assert.equal(canAccept(invite, { now: 2 * DAY }), false);
});
