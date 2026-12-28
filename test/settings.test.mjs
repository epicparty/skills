// `/ep-setup` reads every skill's `## Settings` section: it recommends a value for each setting
// from its "Recommend when" column, and compares the shared steps for drift. These tests keep the
// sections in the shape it reads.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { packSkills } from '../lib/transform.mjs';

const SOURCE = new URL('../skills', import.meta.url).pathname;

/** Each `## Settings` section: a skill's own, and the one in a file that its SKILL.md points to. */
const sections = packSkills(SOURCE).flatMap((skill) =>
  readdirSync(join(SOURCE, skill))
    .filter((file) => file.endsWith('.md'))
    .flatMap((file) => {
      const text = readFileSync(join(SOURCE, skill, file), 'utf8');
      const m = /\n## Settings\n([\s\S]*?)(?=\n## |$)/.exec(text);
      return m ? [{ skill, file, body: m[1] }] : [];
    }),
);

/** The numbered steps that find a setting: from step 1 to the end of step 3. */
function sharedSteps(body) {
  return /^1\. \*\*The settings home\.\*\*[\s\S]*?^3\. \*\*Missing\.\*\*.*$/m.exec(body)?.[0] ?? null;
}

/** Each `###` setting in a section: its heading and its body. */
function settings(body) {
  return body
    .split(/^### /m)
    .slice(1)
    .map((chunk) => {
      const [heading, ...rest] = chunk.split('\n');
      return { heading, body: rest.join('\n') };
    });
}

describe('settings sections', () => {
  it('exist', () => assert.ok(sections.length > 0));

  it('in a second file are named by the section in SKILL.md', () => {
    for (const { skill, file } of sections.filter((s) => s.file !== 'SKILL.md')) {
      const own = sections.find((s) => s.skill === skill && s.file === 'SKILL.md');
      assert.ok(own?.body.includes(`](./${file})`), `${skill}'s ## Settings does not point to ${file}`);
    }
  });

  it('share identical steps wherever they carry them', () => {
    const copies = sections.flatMap(({ skill, body }) => {
      const steps = sharedSteps(body);
      return steps ? [{ skill, steps }] : [];
    });
    assert.ok(copies.length > 1);
    const router = copies.find((c) => c.skill === 'router');
    assert.ok(router, 'the router carries the steps');
    for (const { skill, steps } of copies) assert.equal(steps, router.steps, `${skill} drifted from the router's steps`);
  });

  for (const { skill, body } of sections) {
    for (const setting of settings(body)) {
      it(`${skill} "${setting.heading}" declares a topic, a question and a recommendation for setup`, () => {
        assert.match(setting.body, /^Topic `[a-z-]+`\. Question: \*[^*]+\*$/m);
        // The options table is the first one under the heading; reference tables may follow it.
        const lines = setting.body.split('\n');
        const start = lines.findIndex((line) => line.startsWith('|'));
        const end = lines.findIndex((line, i) => i > start && !line.startsWith('|'));
        const table = lines.slice(start, end < 0 ? undefined : end);
        assert.equal(table[0], '| Option | Follow-up | Recommend when |');
        const rows = table.slice(2).map((line) => line.split(' | ').map((cell) => cell.replace(/^\| |\s*\|$/g, '').trim()));
        assert.ok(rows.length > 0, 'no options');
        for (const row of rows) assert.match(row[0], /^\*\*.+\*\*$/, 'an option is named in bold');
        assert.ok(rows.some((row) => row.at(-1) !== '—'), 'no option says when to recommend it');
      });
    }
  }
});
