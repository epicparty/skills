import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const file = process.env.DATA_FILE ?? 'data/notes.json';
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, JSON.stringify([{ text: 'Water the plants', author: 'Ada' }, { text: 'Order tea' }], null, 2));
console.log(`Seeded ${file}`);
