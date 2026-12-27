import assert from 'node:assert/strict';
import { test } from 'node:test';
import { uploadError } from '../src/upload.mjs';

test('takes a photo within the limit', () => {
  assert.equal(uploadError('en', { type: 'image/jpeg', megabytes: 4 }), null);
});

test('refuses a file that is not a photo', () => {
  assert.match(uploadError('de', { type: 'application/pdf', megabytes: 1 }), /kein Foto/);
});
