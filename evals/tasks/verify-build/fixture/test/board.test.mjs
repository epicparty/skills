import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { addNote, readNotes } from '../src/board.mjs';

const file = () => join(mkdtempSync(join(tmpdir(), 'board-')), 'notes.json');

test('keeps a note', () => {
  const board = file();
  addNote(board, { text: ' Order tea ', author: 'Ada' });
  assert.deepEqual(readNotes(board), [{ text: 'Order tea', author: 'Ada' }]);
});

test('refuses an empty note', () => assert.throws(() => addNote(file(), { text: ' ' }), /needs a text/));
