// The writing-for-agents scan lists the candidates an audit reads. These tests build a small
// project with one planted problem per check, and one decoy per check that must stay quiet.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';

const SCAN = new URL('../skills/writing-for-agents/scripts/scan.mjs', import.meta.url).pathname;

const project = {
  'package.json': JSON.stringify({ name: 'shop', scripts: { lint: 'x', app: "vp run --filter 'shop-app'" } }),
  'apps/app/package.json': JSON.stringify({ name: 'shop-app', scripts: { 'generate:icons': 'x' } }),
  'apps/app/vite.config.ts': `export default defineConfig({
  // A comment with a { brace } and a "string" in it.
  run: { tasks: { build: { command: 'vp build' }, 'test:e2e': { command: "vp test" } } },
});
`,
  'apps/app/src/lib/sign-out.ts': '',
  'apps/app/src/lib/index.ts': '',
  'apps/web/src/lib/index.ts': '',
  'AGENTS.md': `# Shop

Read \`docs/standards/STYLE.md\` before you write code.
`,
  'docs/standards/STYLE.md': `# Style

See \`docs/standards/DEEP.md\` for the rest.
`,
  'docs/standards/DEEP.md': `# Deep

- Run \`pnpm run lint\`, \`pnpm run missing-script\` and \`pnpm run app test:e2e\`.
- Run \`pnpm run app nope\` and \`pnpm -r run anything\`.
- In the app, run \`pnpm run generate:icons\`.
- Sign-out is in \`lib/sign-out.ts\`, and \`sign-out.ts\` again.
- Every package has an \`index.ts\`; the old one was \`lib/gone.ts\`.
- The hosts are in \`~/nowhere-${process.pid}/hosts.md\`.
- Name a test file \`x.test.ts\`, with the \`.tsx\` extension for components.
- The module is [\`sign-out.ts\`](../../apps/app/src/lib/sign-out.ts).
`,
  'apps/app/AGENTS.md': `# App

Run \`pnpm run generate:icons\`.
`,
  'skills/frontend/SKILL.md': `---
name: frontend
description: Builds screens.
---

Read \`README.md\` in the project.
`,
  'skills/plain/SKILL.md': `---
name: plain
description: Plain.
---

Body.
`,
};

let root;
let out;
before(() => {
  root = mkdtempSync(join(tmpdir(), 'scan-'));
  for (const [file, text] of Object.entries(project)) {
    mkdirSync(join(root, dirname(file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  writeFileSync(join(root, 'README.md'), '# Readme\n\nThe old path was `docs/never.md`.\n');
  mkdirSync(join(root, '.claude/skills'), { recursive: true });
  symlinkSync('../../skills/frontend', join(root, '.claude/skills/ep-frontend'));
  symlinkSync('../../skills/plain', join(root, '.claude/skills/plain'));
  out = execFileSync(process.execPath, [SCAN, root], { encoding: 'utf8' });
});
after(() => rmSync(root, { recursive: true, force: true }));

describe('the writing-for-agents scan', () => {
  it('follows a doc named in a code span, and the docs it names in turn', () => {
    assert.match(out, /\| docs\/standards\/STYLE\.md \|/);
    assert.match(out, /\| docs\/standards\/DEEP\.md \|/);
  });

  it('does not follow a bare doc name out of a skill', () => {
    assert.doesNotMatch(out, /\| README\.md \|/);
    assert.doesNotMatch(out, /docs\/never\.md/);
  });

  it('finds scripts and Vite+ tasks in the package that runs them', () => {
    assert.match(out, /DEEP\.md:3 `missing-script`, not in package\.json/);
    assert.match(out, /DEEP\.md:4 `app nope`, not in apps\/app\/package\.json/);
    assert.doesNotMatch(out, /`lint`/);
    assert.doesNotMatch(out, /`test:e2e`/);
    assert.doesNotMatch(out, /apps\/app\/AGENTS\.md:3 `generate:icons`/);
    assert.doesNotMatch(out, /`anything`/);
  });

  it('says which package has a script that the nearest one does not', () => {
    assert.match(out, /DEEP\.md:5 `generate:icons`, not in package\.json; it is in apps\/app\/package\.json/);
  });

  it('points a partial path and a bare name to the one file they can mean', () => {
    assert.match(out, /DEEP\.md:6 `lib\/sign-out\.ts`: is apps\/app\/src\/lib\/sign-out\.ts\?/);
    assert.match(out, /DEEP\.md:6 `sign-out\.ts` is apps\/app\/src\/lib\/sign-out\.ts/);
    assert.match(out, /DEEP\.md:7 `lib\/gone\.ts`\n/);
  });

  it('skips a name that many files share, a stand-in for a kind of file, and a link\'s text', () => {
    assert.doesNotMatch(out, /DEEP\.md:10 /);
    assert.doesNotMatch(out, /`index\.ts`/);
    assert.doesNotMatch(out, /`x\.test\.ts`/);
    assert.doesNotMatch(out, /`\.tsx`/);
  });

  it('lists a path outside the repository that is not on this machine', () => {
    assert.match(out, new RegExp(`## Paths outside the repository[\\s\\S]*DEEP\\.md:8 \`~/nowhere-${process.pid}/hosts\\.md\``));
  });

  it('finds a skill whose name differs from the name it is linked as', () => {
    assert.match(out, /ep-frontend\/SKILL\.md: `name: frontend`, linked as `ep-frontend`/);
    assert.doesNotMatch(out, /`name: plain`/);
  });
});
