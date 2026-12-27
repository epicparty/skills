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
    const stopped = app('doctor', run);
    assert.equal(stopped.status, 1);
    assert.equal(stopped.output, 'FAIL  the copy was stopped: start a new one\n');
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

// A tool of the project that runs the app itself, one per checkout, at an address of its own choosing.
const TOOL = `#!/bin/sh
cd "$(dirname "$0")"
case $1 in
  running) [ -e starting ];;
  up) [ -e refuse ] && { echo not enough memory; exit 1; }
    node server.mjs > address 2>&1 & echo $! > pid
    while ! grep -q http address; do sleep 0.1; done;;
  address) echo "The app is at:"; cat address 2>/dev/null;;
  down) [ -e stuck ] && { echo the unit is masked; exit 1; }; kill "$(cat pid)"; rm pid address;;
esac
`;
const TOOL_SERVER = `import { createServer } from 'node:http';
const server = createServer((request, response) => response.writeHead(request.url === '/up' ? 200 : 404).end('tool'))
  .listen(0, '127.0.0.1', () => console.log('http://127.0.0.1:' + server.address().port + '/'));
`;
const BY_TOOL = { cwd: 'tool', up: './tool.sh up', address: './tool.sh address', stop: './tool.sh down', ready: '/up', check: 'test "{url}/" = "$(cat address)"' };

describe('a copy that a tool of the project runs', () => {
  const tool = (...args) => spawnSync(join(repo, 'tool/tool.sh'), args, { encoding: 'utf8' });
  beforeEach(() => {
    mkdirSync(join(repo, 'tool'));
    writeFileSync(join(repo, 'tool/tool.sh'), TOOL, { mode: 0o755 });
    writeFileSync(join(repo, 'tool/server.mjs'), TOOL_SERVER);
    writeFileSync(join(repo, '.gitignore'), 'pid\naddress\nrefuse\nstuck\nstarting\n');
  });

  it('is found at the address the tool prints, checked there, and ended by the tool', async () => {
    const { url, run, evidence } = start(BY_TOOL);
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);
    assert.equal(await (await fetch(url)).text(), 'tool');
    assert.ok(existsSync(evidence));
    const well = app('doctor', run);
    assert.equal(well.status, 0);
    assert.match(well.output, /^ok {4}`check` passes$/m);
    writeFileSync(join(repo, 'tool/new.mjs'), '');
    // `start` refuses while this one runs, so the way on begins with `stop`.
    assert.match(app('doctor', run).output, /code changed .*`stop` this one, then start a new one: tool\/new\.mjs/);

    assert.equal(app('stop', run).status, 0);
    await assert.rejects(fetch(url));
    assert.match(app('doctor', run).output, /was stopped/);
  });

  it('leaves an app alone that was already running', async () => {
    tool('up');
    const { status, output } = app('start', harness(BY_TOOL));
    assert.equal(status, 1);
    assert.match(output, /already runs at http/);
    const url = tool('address').stdout.trim().split('\n').at(-1);
    assert.equal((await fetch(`${url}up`)).status, 200);
    tool('down');
  });

  it('leaves an app alone that is still starting, when the tool can tell', () => {
    const config = { ...BY_TOOL, running: './tool.sh running' };
    writeFileSync(join(repo, 'tool/starting'), '');
    const { status, output } = app('start', harness(config));
    assert.equal(status, 1);
    assert.match(output, /already runs, or is starting/);
    assert.ok(!existsSync(join(repo, 'tool/pid')), '`up` was not run');
    rmSync(join(repo, 'tool/starting'));
    assert.equal(app('stop', start(config).run).status, 0);
  });

  it('says why the tool refused, and that an app it could not end may still run', () => {
    writeFileSync(join(repo, 'tool/refuse'), '');
    const refused = app('start', harness(BY_TOOL));
    assert.equal(refused.status, 1);
    assert.match(refused.output, /`up` failed[\s\S]*not enough memory/);
    made.push(/Log: (.*)\/app\.log/.exec(refused.output)[1]);
    rmSync(join(repo, 'tool/refuse'));

    const { run } = start(BY_TOOL);
    writeFileSync(join(repo, 'tool/stuck'), '');
    const stuck = app('stop', run);
    assert.equal(stuck.status, 1);
    assert.match(stuck.output, /the unit is masked[\s\S]*may still run/);
    assert.equal(app('doctor', run).status, 0, 'the record still describes the running app');
    rmSync(join(repo, 'tool/stuck'));
    assert.equal(app('stop', run).status, 0);
  });

  it('refuses a block that could not work', () => {
    for (const [change, reason] of [
      [{ serve: 'node x' }, /both `up` and `serve`/],
      [{ stop: undefined }, /`up` without `stop`/],
      [{ up: undefined }, /`address` without `up`/],
      [{ up: undefined, address: undefined, running: 'true' }, /`running` without `up`/],
      [{ env: { ORIGIN: '{url}' } }, /uses \{url\} in env/],
    ]) assert.match(app('start', harness({ ...BY_TOOL, ...change })).output, reason);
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
