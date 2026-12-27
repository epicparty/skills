// `skills/verify/web/explore.mjs` judges an exploration. A stand-in for Bombadil plays the runs, so
// these need no browser: each one is a run that the script must not mistake for another.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it, mock } from 'node:test';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

const SCRIPT = new URL('../skills/verify/web/explore.mjs', import.meta.url).pathname;

// `test` prints the log and leaves a trace; `trace --json` prints that trace back.
const STAND_IN = `#!/usr/bin/env node
const { readFileSync, writeFileSync } = require('node:fs');
const args = process.argv.slice(2);
if (args[0] === 'trace') return process.stdout.write(readFileSync(args.at(-1), 'utf8'));
const run = JSON.parse(process.env.RUN);
const url = args[2];
const limit = parseFloat(args[args.indexOf('--time-limit') + 1]) * 1000;
const states = run.states.map((s, i) => JSON.stringify({ index: i, metadata: {
  timestamp: (s.at ?? i * (limit / run.states.length)) * 1000, action: s.action ?? null, state: { url: s.url ?? new URL(s.path ?? '', url).href },
  snapshots: [{ name: 'page', value: { blank: false, busy: false, controls: 3, ...s.page } }] } }));
writeFileSync(args[args.indexOf('--output-path') + 1], states.join('\\n'));
console.log((run.log ?? []).join('\\n'));
process.exit(run.code ?? 0);
`;

const presses = (n, path) => Array.from({ length: n }, () => ({ action: { Click: {} }, path }));

let bin;
let server;
let origin;
before(async () => {
  bin = mkdtempSync(join(tmpdir(), 'explore-test-'));
  // Where the script keeps the Bombadil it downloaded, so nothing here goes to the network.
  const version = /BOMBADIL_VERSION = '([^']+)'/.exec(readFileSync(SCRIPT, 'utf8'))[1];
  const cached = join(bin, 'epicparty-skills', `bombadil-${version}`, 'node_modules', '.bin');
  mkdirSync(cached, { recursive: true });
  writeFileSync(join(cached, 'bombadil'), STAND_IN);
  chmodSync(join(cached, 'bombadil'), 0o755);
  server = createServer((_, response) => response.end('ok'));
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  origin = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  rmSync(bin, { recursive: true });
});

/** Runs the script with the stand-in playing `run`. */
function explore(run, args = [origin]) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [SCRIPT, ...args, '--out', join(bin, 'out')], {
      env: { ...process.env, XDG_CACHE_HOME: bin, RUN: JSON.stringify(run) },
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (data) => (output += data));
    child.on('close', (code) => done({ code, output }));
  });
}

describe('the look of a walk', () => {
  // The page itself is tried by `--self-test`, in a real browser: here, that what is printed can be sent to one.
  it('is one expression that needs nothing else, and names the rules a page breaks', async () => {
    const { code, output } = await explore({}, ['--look']);
    assert.equal(code, 0, output);
    const nothing = { querySelectorAll: () => [], body: { innerText: 'Total: NaN' }, activeElement: null, documentElement: { scrollWidth: 800 } };
    const window = { document: nothing, innerWidth: 800, performance: { getEntriesByType: () => [{ responseStatus: 500 }] } };
    window.window = window;
    const { broken, page } = runInNewContext(output, { window });
    assert.deepEqual([...broken], ['noMissingOrFailedPage', 'noRawValuesShown', 'alwaysAWayOn']);
    assert.equal(page.status, 500);
  });

  it('sees the controls that only a role tells', async () => {
    const { output } = await explore({}, ['--look']);
    for (const role of ['link', 'radio', 'button', 'menuitemradio']) {
      const control = { tagName: 'DIV', textContent: '', getAttribute: (name) => (name === 'role' ? role : null), closest: () => null, matches: () => false, querySelector: () => null, getBoundingClientRect: () => ({ width: 9, height: 9 }) };
      const document = { querySelectorAll: (selector) => (selector.split(', ').includes(`[role=${role}]`) ? [control] : []), body: { innerText: 'Friends' }, activeElement: null, documentElement: { scrollWidth: 800 } };
      const window = { document, innerWidth: 800, getComputedStyle: () => ({}), performance: { getEntriesByType: () => [] } };
      window.window = window;
      const { broken, page } = runInNewContext(output, { window });
      assert.equal(page.controls, 1, role);
      assert.deepEqual([...broken], ['everyControlHasAName']);
    }
  });
});

describe('a rule that asks for time', () => {
  it('gets all of it, however long the page loaded first', async () => {
    const dir = join(bin, 'steer');
    const browser = join(dir, 'node_modules/@antithesishq/bombadil');
    mkdirSync(browser, { recursive: true });
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    writeFileSync(join(browser, 'package.json'), '{"type":"module","exports":{"./browser":"./browser.js"}}');
    writeFileSync(join(browser, 'browser.js'), 'export const extract = () => ({ current: [] });\n');
    cpSync(new URL('../skills/verify/web/steer.ts', import.meta.url), join(dir, 'steer.ts'));
    const { lingers, lingerWhile } = await import(pathToFileURL(join(dir, 'steer.ts')));

    mock.timers.enable({ apis: ['Date'] });
    try {
      let [loading, saving] = [true, false];
      lingerWhile(() => loading);
      lingerWhile(() => saving);
      assert.equal(lingers(), true);
      mock.timers.tick(10_000);
      saving = true;
      assert.equal(lingers(), true);
      mock.timers.tick(5_000);
      loading = false;
      assert.equal(lingers(), true);
      mock.timers.tick(10_000);
      assert.equal(lingers(), true, '15 s into its own wait, and 25 s after the load began');
      mock.timers.tick(1_000);
      assert.equal(lingers(), false, 'a wait that never ends is left in the end');
    } finally {
      mock.timers.reset();
    }
  });
});

describe('an exploration', () => {
  it('passes when it pressed its way around and every rule held', async () => {
    const { code, output } = await explore({ states: [...presses(8, '/'), ...presses(8, '/basket')] });
    assert.equal(code, 0, output);
    assert.match(output, /Pages reached \(2 in all, .*\):\n {2}\/ \(8\)\n {2}\/basket \(8\)\n/);
  });

  it('fails on a broken rule, and shows the first case of it', async () => {
    const { code, output } = await explore({
      code: 2,
      states: presses(12),
      log: ['noRawValuesShown was violated:', '', 'rawValues: NaN', '00:01.000 Waiting', 'noRawValuesShown was violated:', 'later'],
    });
    assert.equal(code, 2, output);
    assert.match(output, /BROKEN noRawValuesShown, 2 time\(s\), from \/\nrawValues: NaN/);
    assert.doesNotMatch(output, /later/);
  });

  it('proves nothing when it hardly pressed anything', async () => {
    const { code, output } = await explore({ states: Array.from({ length: 40 }, () => ({ action: 'Wait' })) });
    assert.equal(code, 1, output);
    assert.match(output, /pressed or typed 0 times/);
  });

  it('proves nothing about a page it was to reach and did not', async () => {
    const { code, output } = await explore({ states: presses(20, '/') }, [origin, '--expect', '/orders']);
    assert.equal(code, 1, output);
    assert.match(output, /\/orders was never reached/);
  });

  it('proves nothing when it ends in the middle of a wait', async () => {
    const states = [...presses(12).map((state, i) => ({ ...state, at: i * 50 })), { at: 1000, page: { busy: true } }, { at: 4000, page: { busy: true } }];
    const { code, output } = await explore({ states }, [origin, '--seconds', '4']);
    assert.equal(code, 1, output);
    assert.match(output, /for 3\.0 s: run it longer/);
  });

  it('proves nothing when most of its time went before the first page', async () => {
    const states = presses(20).map((state, i) => ({ ...state, at: 30_000 + i * 275 }));
    const { code, output } = await explore({ states }, [origin, '--seconds', '40']);
    assert.equal(code, 1, output);
    assert.match(output, /explored for 5\.2 s of its 40/);
  });

  it('tells screens apart that share a path', async () => {
    const states = [...presses(10, '/?view=map&zoom=2'), ...presses(10, '/?view=list'), ...presses(10, '/#/orders')];
    const reached = await explore({ states }, [origin, '--start', '/?view=map', '--expect', '/', '--expect', '/#/orders']);
    assert.equal(reached.code, 0, reached.output);
    assert.match(reached.output, /\/ \(30\): \?view=map&zoom=2 \(10\), \?view=list \(10\), #\/orders \(10\)/);

    const missed = await explore({ states }, [origin, '--expect', '/?view=settings', '--expect', '/#/basket']);
    assert.equal(missed.code, 1, missed.output);
    assert.match(missed.output, /- \/\?view=settings was never reached\n- \/#\/basket was never reached/);
  });

  it('takes a query in another order for the same screen, and keeps every screen in a file', async () => {
    const states = [...presses(6, '/?view=map&zoom=2'), ...presses(6, '/?zoom=2&view=map'), ...Array.from({ length: 20 }, (_, i) => presses(1, `/?item=${i}`)[0])];
    const { code, output } = await explore({ states });
    assert.equal(code, 0, output);
    assert.match(output, /\?view=map&zoom=2 \(12\).*, 6 more/);
    const file = /Pages reached \(21 in all, listed in (.*)\):/.exec(output)[1];
    const lines = readFileSync(file, 'utf8').trim().split('\n');
    assert.equal(lines.length, 21);
    assert.equal(lines[0], '12\t/?view=map&zoom=2');
  });

  it('names the press that left the app', async () => {
    const { code, output } = await explore({
      code: 1,
      states: [...presses(12), { action: { Click: {} }, url: 'about:blank' }],
      log: ['00:04.000 Clicking <button> "Back"', 'Error: no actions available'],
    });
    assert.equal(code, 2, output);
    assert.match(output, /BROKEN staysInTheApp[\s\S]*about:blank, by: 00:04\.000 Clicking <button> "Back"/);
  });

  it('proves nothing when the explorer fails', async () => {
    const { code, output } = await explore({ code: 1, states: presses(12), log: ['Error: no browser found'] });
    assert.equal(code, 1, output);
    assert.match(output, /no browser found/);
  });

  it('refuses an address that is not this machine', async () => {
    const { code, output } = await explore({ states: [] }, ['https://app.example.com']);
    assert.equal(code, 1, output);
    assert.match(output, /not this machine/);
  });

  it('refuses rules that leave the general ones out', async () => {
    const own = join(bin, 'own.ts');
    writeFileSync(own, 'export const mine = 1;\n');
    const { code, output } = await explore({ states: presses(12) }, [origin, '--rules', own]);
    assert.equal(code, 1, output);
    assert.match(output, /leaves the general rules .* out/);
    writeFileSync(own, 'export * from "./general.ts";\n');
    assert.equal((await explore({ states: presses(12) }, [origin, '--rules', own])).code, 0);
  });

  it('says that the app does not answer', async () => {
    const { code, output } = await explore({ states: [] }, ['http://127.0.0.1:1']);
    assert.equal(code, 1, output);
    assert.match(output, /Nothing answers/);
  });
});
