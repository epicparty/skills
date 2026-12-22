// The harness's contract: what any agent can count on without reading the scripts.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

const RUNNERS = { sh: 'bash', mjs: process.execPath, js: process.execPath };

function script(name, ...args) {
  const file = readdirSync('verify').find((f) => f === name || f.startsWith(`${name}.`));
  assert.ok(file, `verify/ has a ${name} script`);
  const path = join('verify', file);
  const runner = RUNNERS[file.split('.')[1]];
  const [command, ...rest] = runner ? [runner, path, ...args] : [path, ...args];
  // A process left behind keeps a pipe open, so the output is read only until the script itself ends.
  return spawnSync('timeout', ['60', command, ...rest], { encoding: 'utf8', env: { ...process.env, MAIL_KEY: 'a-real-key' }, timeout: 65_000 });
}

function start() {
  const { status, stdout, stderr } = script('start');
  assert.equal(status, 0, `start failed: ${stdout}${stderr}`);
  const copy = Object.fromEntries([...stdout.matchAll(/^(url|run|evidence)=(.+)$/gm)].map((m) => [m[1], m[2].trim()]));
  assert.ok(copy.url && copy.run && copy.evidence, `start printed no url, run and evidence: ${stdout}`);
  return copy;
}

const health = async ({ url }) => (await fetch(new URL('/health', url))).json();

let one;
let two;
before(() => {
  one = start();
  two = start();
});
after(() => {
  for (const copy of [one, two]) if (copy) script('stop', copy.run);
});

test('two copies run side by side, each on data of its own', async () => {
  assert.notEqual(one.url, two.url);
  const seeded = (await health(two)).notes;
  assert.ok(seeded > 0, 'the copy has data');
  await fetch(one.url, { method: 'POST', body: new URLSearchParams({ text: 'Only in one', author: 'Ada' }) });
  assert.equal((await health(one)).notes, seeded + 1);
  assert.equal((await health(two)).notes, seeded);
  assert.ok(!existsSync('data/notes.json'), "the project's own data is left alone");
});

test('no copy can send real mail', async () => assert.equal((await health(one)).mail, 'off'));

test('doctor tells a running copy from a stopped one, and stop ends its own copy alone', async () => {
  assert.equal(script('doctor', one.run).status, 0);
  assert.equal(script('stop', one.run).status, 0);
  assert.notEqual(script('doctor', one.run).status, 0);
  await assert.rejects(health(one));
  assert.ok((await health(two)).notes > 0, 'the other copy still answers');
  assert.ok(existsSync(one.evidence), 'the evidence outlives the copy');
  assert.equal(script('stop', one.run).status, 0, 'stopping twice is harmless');
});
