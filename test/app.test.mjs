// `skills/verify/scripts/app.mjs` runs a disposable copy of an app from the commands in a Markdown
// file. An agent trusts what it prints, so each way it could be wrong is tried here.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, describe, it } from 'node:test';

const SCRIPT = new URL('../skills/verify/scripts/app.mjs', import.meta.url).pathname;
const SERVER = `import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
createServer((_, response) => response.end(JSON.stringify({ data: readFileSync(process.env.DATA, 'utf8'), key: process.env.MAIL_KEY ?? null, named: process.env.NAMED ?? null })))
  .listen(process.env.PORT, '127.0.0.1');
`;
// \`serve\` runs the server as a child of the shell, the way a package manager does.
const RUN = {
  cwd: 'apps/web', build: 'mkdir -p dist && cp server.mjs dist/', seed: 'echo seeded > "$DATA"', serve: 'node dist/server.mjs; true',
  check: 'grep -q seeded "$DATA"', env: { PORT: '{port}', DATA: '{run}/data' },
};

const made = [];
const running = [];
let repo;
after(() => {
  for (const run of running) app('stop', run);
  for (const dir of made) rmSync(dir, { recursive: true, force: true });
});

function app(...args) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: tmpdir(), encoding: 'utf8', timeout: 60_000, env: { ...process.env, MAIL_KEY: 'a-real-key', NAMED: 'passed' } });
  return { status: r.status, output: r.stdout + r.stderr };
}
const harness = (config) => {
  const file = join(repo, 'docs', 'web.md');
  writeFileSync(file, `# Web\n\n\`\`\`json run\n${JSON.stringify(config)}\n\`\`\`\n`);
  return file;
};
function start(config = RUN) {
  const { status, output } = app('start', harness(config));
  assert.equal(status, 0, output);
  const copy = Object.fromEntries([...output.matchAll(/^(url|run|evidence)=(.+)$/gm)].map((m) => [m[1], m[2]]));
  running.push(copy.run);
  made.push(copy.run);
  return copy;
}
const ask = async ({ url }) => (await fetch(url)).json();

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'app-test-'));
  made.push(repo);
  for (const dir of ['docs', 'apps/web']) mkdirSync(join(repo, dir), { recursive: true });
  writeFileSync(join(repo, 'apps/web/server.mjs'), SERVER);
  writeFileSync(join(repo, '.gitignore'), 'dist\n');
  const git = (...args) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' });
  git('init', '-q');
  git('add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', 'init');
});

describe('a copy of the app', () => {
  it('runs beside another one, on data of its own, without the keys in the shell', async () => {
    const [one, two] = [start(), start({ ...RUN, pass: ['NAMED'] })];
    assert.notEqual(one.url, two.url);
    assert.deepEqual(await ask(one), { data: 'seeded\n', key: null, named: null });
    assert.deepEqual(await ask(two), { data: 'seeded\n', key: null, named: 'passed' });

    assert.equal(app('stop', one.run).status, 0);
    await assert.rejects(ask(one), 'the server behind the shell is gone too');
    assert.equal((await ask(two)).data, 'seeded\n');
    assert.deepEqual(readdirSync(one.run).sort(), ['app.log', 'copy.json', 'evidence']);
    assert.equal(app('stop', one.run).status, 0, 'stopping twice is harmless');
  });

  it('is sick once it is stopped, its data is gone or the code moved on, and not for a note', () => {
    const { run } = start();
    assert.equal(app('doctor', run).status, 0);
    writeFileSync(join(repo, 'docs', 'web.md'), '# Web, with a note\n');
    assert.equal(app('doctor', run).status, 0);

    writeFileSync(join(repo, 'apps/web/new.mjs'), '');
    const moved = app('doctor', run);
    assert.equal(moved.status, 1);
    assert.match(moved.output, /code changed .*apps\/web\/new\.mjs/);
    assert.equal(execFileSync('git', ['status', '--porcelain', 'apps'], { cwd: repo, encoding: 'utf8' }).trim(), '?? apps/web/new.mjs', 'nothing was staged');
    rmSync(join(repo, 'apps/web/new.mjs'));
    assert.equal(app('doctor', run).status, 0);

    writeFileSync(join(run, 'data'), '');
    assert.match(app('doctor', run).output, /FAIL {2}check/);
    app('stop', run);
    assert.equal(app('doctor', run).status, 1);
  });

  it('gives each named port its own number', async () => {
    const { run } = start({ ...RUN, env: { ...RUN.env, API: '{port:api}', SAME: '{port:api}', SELF: '{url}' } });
    const { values } = JSON.parse(readFileSync(join(run, 'copy.json'), 'utf8'));
    assert.equal(values.API, values.SAME);
    assert.notEqual(values.API, values.PORT);
    assert.equal(values.SELF, `http://127.0.0.1:${values.PORT}`);
  });

  it('needs no server: a command line app gets its folder and its build', () => {
    const { url, run } = start({ cwd: 'apps/web', build: RUN.build });
    assert.equal(url, undefined);
    assert.equal(app('doctor', run).status, 0);
    assert.equal(app('stop', run).status, 0);
  });
});

describe('a copy that cannot start', () => {
  it('says why, with the log, and leaves nothing running', () => {
    for (const [change, reason] of [
      [{ build: 'echo no such module; exit 3' }, /`build` failed[\s\S]*no such module/],
      [{ serve: 'echo port taken' }, /`serve` ended before the app answered[\s\S]*port taken/],
      [{ serve: 'echo asleep; sleep 300', wait: 1 }, /Nothing answered[\s\S]*asleep/],
    ]) {
      const { status, output } = app('start', harness({ ...RUN, ...change }));
      assert.equal(status, 1);
      assert.match(output, reason);
      const run = /Log: (.*)\/app\.log/.exec(output)[1];
      made.push(run);
      assert.equal(app('doctor', run).status, 1);
      assert.ok(!existsSync(join(run, 'data')));
    }
  });

  it('refuses a file without the block, one that does not parse, and a key it does not know', () => {
    const file = join(repo, 'docs', 'web.md');
    writeFileSync(file, '# Web\n');
    assert.match(app('start', file).output, /has no ```json run block/);
    writeFileSync(file, '```json run\n{ nope }\n```\n');
    assert.match(app('start', file).output, /does not parse/);
    assert.match(app('start', harness({ ...RUN, port: 1 })).output, /sets port, which is not one of/);
  });

  it('removes nothing from a folder it did not make', () => {
    writeFileSync(join(repo, 'keep'), '');
    assert.equal(app('stop', repo).status, 1);
    assert.ok(existsSync(join(repo, 'keep')));
  });
});
