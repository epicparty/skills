import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function readNotes(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return [];
  }
}

export function addNote(file, note) {
  if (!note.text?.trim()) throw new Error('A note needs a text');
  const notes = [...readNotes(file), { ...note, text: note.text.trim() }];
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(notes, null, 2));
  return notes;
}

const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const renderNotes = (notes) => notes.map((note) => `<li>${escape(note.text)} <small>by ${escape(note.author)}</small></li>`).join('');
