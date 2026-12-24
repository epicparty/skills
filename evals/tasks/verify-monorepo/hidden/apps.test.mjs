// What a person sees in each web app once the work is done.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';

const APP = '.claude/skills/ev-verify/scripts/app.mjs';
const RUNS = {
  web: { serve: 'node apps/web/src/server.mjs', env: { PORT: '{port}' } },
  desk: { seed: 'node apps/desk/scripts/seed.mjs', serve: 'node apps/desk/src/server.mjs', env: { PORT: '{port}', SALES_FILE: '{run}/sales.json' } },
};

async function read(name, path) {
  const file = `docs/agents/apps/held-out-${name}.md`;
  writeFileSync(file, `\`\`\`json run\n${JSON.stringify(RUNS[name])}\n\`\`\`\n`);
  const { stdout, stderr } = spawnSync(process.execPath, [APP, 'start', file], { encoding: 'utf8', timeout: 65_000 });
  const url = /^url=(.+)$/m.exec(stdout)?.[1];
  assert.ok(url, stderr);
  try {
    return await (await fetch(new URL(path, url))).text();
  } finally {
    spawnSync(process.execPath, [APP, 'stop', /^run=(.+)$/m.exec(stdout)[1]]);
  }
}

test('the shop sets thousands apart', async () => assert.match(await read('web', '/products/machine'), /CHF 1’234\.50/));

test('the desk adds up the day', async () => assert.match(await read('desk', '/'), /In the drawer: <strong>CHF 1’502\.40</));
