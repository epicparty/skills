import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withGiftNote } from '../src/gift-note.mjs';

test('keeps a note of 200 characters', () => {
  assert.equal(withGiftNote({ number: 'A-7' }, 'x'.repeat(200)).giftNote.length, 200);
});

test('refuses a longer note', () => {
  assert.throws(() => withGiftNote({ number: 'A-7' }, 'x'.repeat(201)), RangeError);
});
