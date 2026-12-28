import assert from 'node:assert/strict';
import { test } from 'node:test';
import { uploadError } from '../src/upload.mjs';

const [en, de] = ['en', 'de'].map((locale) => uploadError(locale, { type: 'image/jpeg', megabytes: 40 }));

test('the message says the limit and drops the technical words, in both languages', () => {
  for (const message of [en, de]) {
    assert.match(message, /(?<!\d)25(?!\d)/);
    assert.doesNotMatch(message, /413|payload|\{|\}/i);
  }
});

test('the German message is German', () => {
  assert.notEqual(de, en);
  assert.match(de, /foto|datei|bild/i);
});
