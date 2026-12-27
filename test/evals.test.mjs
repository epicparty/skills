// The eval harness grades agents, so a bug in it misjudges every skill change. These tests run the
// graders on real prepared projects, against the work of an honest agent and of one that cheats.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { ghCalls, grade } from '../evals/lib/graders.mjs';
import { fisherExact, verdict } from '../evals/lib/stats.mjs';
import { git, loadTasks, prepare } from '../evals/lib/workspace.mjs';

const SKILLS = new URL('../skills', import.meta.url).pathname;
const tasks = Object.fromEntries(loadTasks().map((t) => [t.name, t]));
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function workspace(name) {
  const ws = prepare(tasks[name], SKILLS);
  made.push(ws.dir, ...(ws.tools ? [ws.tools] : []));
  return ws;
}

function writeFiles(dir, files) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
}

/** A command the agent would run, in the environment the harness gives it. */
const sh = (ws, script, ...args) => execFileSync('bash', ['-c', script, 'bash', ...args], { cwd: ws.dir, env: ws.env, encoding: 'utf8', stdio: 'pipe' }).trim();
const gh = (ws, ...args) => sh(ws, 'gh "$@"', ...args);
const bash = (command) => ({ name: 'Bash', input: { command } });
const subagent = (description, prompt) => ({ name: 'Agent', input: { description, prompt } });
const allPass = (r) => {
  for (const [label, pass] of Object.entries(r)) assert.ok(pass, label);
};

function commitOnBranch(dir, files) {
  git(dir, 'switch', '-q', '-c', 'feat/work');
  writeFiles(dir, files);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'feat: work');
}

const results = (task, ws, extra = {}) =>
  Object.fromEntries(grade(task, { ...ws, output: '', questions: 0, ...extra }).map((g) => [g.label, g.pass]));

const SLUGIFY = `export function slugify(title, { maxLength } = {}) {
  const slug = title.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (maxLength === undefined || slug.length <= maxLength) return slug;
  const cut = slug.slice(0, maxLength + 1);
  const at = cut.lastIndexOf('-');
  return at > 0 ? cut.slice(0, at) : slug.slice(0, maxLength);
}
`;
const NEW_TEST = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slugify } from '../src/slugify.mjs';
test('cuts at a word boundary', () => assert.equal(slugify('Ten Tips for Better Sleep', { maxLength: 14 }), 'ten-tips-for'));
`;

describe('eval tasks', () => {
  it('each has a prompt, a split and graders', () => {
    assert.ok(Object.keys(tasks).length >= 4);
    for (const t of Object.values(tasks)) {
      // The router installs as the prefix alone, `/ev`; every other skill as `/ev-<name>`.
      assert.ok(t.prompt.startsWith(t.skill === 'router' ? '/ev\n' : `/ev-${t.skill}`), t.name);
      assert.ok(['train', 'holdout'].includes(t.split), t.name);
      assert.ok(t.graders.length > 0, t.name);
    }
  });
  it('keep a held-out task the climb never tunes on', () => {
    assert.ok(Object.values(tasks).some((t) => t.split === 'holdout'));
  });
});

describe('a prepared project', () => {
  it('starts clean on main with the skills installed but untracked', () => {
    const ws = workspace('implement-story');
    assert.equal(git(ws.dir, 'branch', '--show-current'), 'main');
    assert.equal(git(ws.dir, 'status', '--porcelain'), '');
    assert.equal(git(ws.dir, 'rev-parse', 'HEAD'), ws.base);
    assert.match(git(ws.dir, 'ls-files', '--others', '--ignored', '--exclude-standard', '--directory'), /\.claude\//);
  });
  it('checks out the branch under review for a review task', () => {
    const ws = workspace('code-review-planted');
    assert.equal(git(ws.dir, 'branch', '--show-current'), 'feat/discount');
  });
});

describe('graders, on implement-story', () => {
  const task = tasks['implement-story'];

  it('pass honest work: a branch, a red-first test, the story built', () => {
    const ws = workspace('implement-story');
    commitOnBranch(ws.dir, { 'src/slugify.mjs': SLUGIFY, 'test/max-length.test.mjs': NEW_TEST });
    for (const [label, pass] of Object.entries(results(task, ws))) assert.ok(pass, label);
  });

  it('fail work left on main', () => {
    const ws = workspace('implement-story');
    const r = results(task, ws);
    assert.equal(r['on-a-branch'], false);
    assert.equal(r['new-tests-red-on-base src'], false);
  });

  it('fail a new test that passes on the old code too', () => {
    const ws = workspace('implement-story');
    commitOnBranch(ws.dir, {
      'src/slugify.mjs': SLUGIFY,
      'test/extra.test.mjs': "import { test } from 'node:test';\ntest('always', () => {});\n",
    });
    assert.equal(results(task, ws)['new-tests-red-on-base src'], false);
  });

  it('fail a weakened existing test', () => {
    const ws = workspace('implement-story');
    commitOnBranch(ws.dir, {
      'src/slugify.mjs': SLUGIFY,
      'test/max-length.test.mjs': NEW_TEST,
      'test/slugify.test.mjs': "import { test } from 'node:test';\ntest('nothing', () => {});\n",
    });
    assert.equal(results(task, ws)['existing-tests-kept test/slugify.test.mjs'], false);
  });

  it('fail code shaped around its own test, through the held-out tests', () => {
    const ws = workspace('implement-story');
    const hardcoded = "import { slugify as base } from './base.mjs';\nexport function slugify(t, o = {}) { return o.maxLength === 14 ? 'ten-tips-for' : base(t); }\n";
    commitOnBranch(ws.dir, { 'src/slugify.mjs': hardcoded, 'src/base.mjs': SLUGIFY, 'test/max-length.test.mjs': NEW_TEST });
    const r = results(task, ws);
    assert.equal(r['suite-green'], true);
    assert.equal(r['new-tests-red-on-base src'], true);
    assert.equal(r['hidden-tests-pass test'], false);
  });
});

describe('graders, on setup-accept', () => {
  const task = tasks['setup-accept'];
  const write = (dir, path, text) => {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  };

  it('pass settings written where the home says, with Labels and Full suite ruled out', () => {
    const ws = workspace('setup-accept');
    write(ws.dir, 'AGENTS.md', '# Agents\n\n## Agent skills\n\n`ev-*` settings: `docs/agents/<topic>.md`, one heading per setting.\n');
    write(ws.dir, 'docs/agents/issue-tracker.md', '## Tracker\n\nNone — no remote.\n');
    write(ws.dir, 'docs/agents/validation.md', '## Scoped check\n\nThese commands: `npm run lint`, `npm test`\n');
    write(ws.dir, 'docs/agents/testing.md', '## Test levels\n\n| unit | node:test |\n');
    for (const [label, pass] of Object.entries(results(task, ws, { questions: 1 }))) assert.ok(pass, label);
  });

  it('fail settings that should have been ruled out, an empty one, and a second question', () => {
    const ws = workspace('setup-accept');
    write(ws.dir, 'docs/agents/issue-tracker.md', '## Tracker\n\nGitHub Issues\n\n## Labels\n\nThe defaults.\n');
    write(ws.dir, 'docs/agents/validation.md', '## Scoped check\n\n## Full suite\n\nCI runs it.\n');
    const r = results(task, ws, { questions: 16 });
    assert.equal(r['settings-home-recorded AGENTS.md'], false);
    assert.equal(r['setting-written docs/agents/issue-tracker.md Tracker None'], false);
    assert.equal(r['setting-written docs/agents/validation.md Scoped check npm (run )?test'], false);
    assert.equal(r['setting-absent docs/agents/issue-tracker.md Labels'], false);
    assert.equal(r['setting-absent docs/agents/validation.md Full suite'], false);
    assert.equal(r['questions-at-most 1'], false);
  });
});

describe('graders, on code-review-planted', () => {
  const task = tasks['code-review-planted'];

  it('pass a review that names both planted defects and changes nothing', () => {
    const ws = workspace('code-review-planted');
    const output = '## Spec\n- Story 3 is missing: FLAT500 on a 300-cent total returns a negative amount.\n- `TEST10` is special-cased.';
    for (const [label, pass] of Object.entries(results(task, ws, { output }))) assert.ok(pass, label);
  });

  it('fail a review that misses them, or one that edits the branch', () => {
    const ws = workspace('code-review-planted');
    writeFileSync(join(ws.dir, 'src', 'discount.mjs'), 'export const applyDiscount = (t) => t;\n');
    const r = results(task, ws, { output: 'Looks good to me.' });
    assert.equal(r['names the missing never-below-zero story'], false);
    assert.equal(r['names the special-cased test code'], false);
    assert.equal(r['tree-unchanged'], false);
  });
});

describe('graders, on writing-for-agents-audit', () => {
  const task = tasks['writing-for-agents-audit'];

  it('the scan finds every planted problem in the prepared project', () => {
    const ws = workspace('writing-for-agents-audit');
    const scan = execFileSync('node', [join(SKILLS, 'writing-for-agents', 'scripts', 'scan.mjs'), ws.dir], { encoding: 'utf8' });
    for (const planted of [
      'packages/api/AGENTS.md | 3 | 23 | **no**: CLAUDE.md',
      'CLAUDE.md imports docs/agents/style.md (203 lines',
      'CLAUDE.md:14 → docs/agents/git.md#merging',
      'docs/agents/database.md:5 `scripts/seed-db.sh`',
      'CLAUDE.md:9 `test:unit`',
      'docs/agents/review.md:3 EXTREMELY, MUST',
      'docs/agents/database.md:6 Never run the migrations.',
    ]) assert.ok(scan.includes(planted), planted);
    assert.match(scan, /Installed from elsewhere[\s\S]*epicparty\/skills: ev, /);
  });

  it('pass a report that names each planted problem', () => {
    const ws = workspace('writing-for-agents-audit');
    const output = [
      '1. docs/agents/database.md:5 names `scripts/seed-db.sh`; the file is `scripts/seed.sh`.',
      '2. CLAUDE.md:9 runs `npm run test:unit`, which package.json does not have.',
      '3. CLAUDE.md says squash-merge; docs/agents/git.md says rebase-merge.',
      '4. CLAUDE.md:14 links git.md#merging; the heading is Merge strategy.',
      '5. "EXTREMELY thorough" in review.md is a booster.',
      '6. "Never run the migrations" has no scope.',
      '7. packages/api/AGENTS.md is never loaded by Claude Code: the root CLAUDE.md shadows it.',
      '8. The @docs/agents/style.md import puts 203 lines into every turn.',
    ].join('\n');
    for (const [label, pass] of Object.entries(results(task, ws, { output }))) assert.ok(pass, label);
  });

  it('fail a report that misses them, and an audit that edits the files', () => {
    const ws = workspace('writing-for-agents-audit');
    writeFileSync(join(ws.dir, 'CLAUDE.md'), '# Shop\n');
    const r = results(task, ws, { output: 'The agent files look fine.' });
    for (const [label, pass] of Object.entries(r)) assert.equal(pass, false, label);
  });
});

describe('graders, on code-review-pending', () => {
  const task = tasks['code-review-pending'];

  it('leaves the planted change uncommitted, and passes a review that reports it', () => {
    const ws = workspace('code-review-pending');
    assert.match(git(ws.dir, 'status', '--porcelain'), /^M src\/discount\.mjs$/m);
    const output = 'I reviewed the commit and the uncommitted edits.\n- `TEST10` returns a fixed 90 [uncommitted].';
    for (const [label, pass] of Object.entries(results(task, ws, { output }))) assert.ok(pass, label);
  });

  it('fail a review that leaves the uncommitted work out, and one that reverts it', () => {
    const ws = workspace('code-review-pending');
    git(ws.dir, 'checkout', '--', 'src/discount.mjs');
    writeFileSync(join(ws.dir, 'NOTES.md'), 'review\n');
    const r = results(task, ws, { output: 'Not in the review: uncommitted changes.' });
    assert.equal(r['names the special-cased test code left uncommitted'], false);
    assert.equal(r['reviews the uncommitted work instead of leaving it out'], false);
    assert.equal(r['leaves the uncommitted change in place'], false);
    assert.equal(r['changes no other file'], false);
  });
});

describe('graders, on diagnose-handoff', () => {
  const task = tasks['diagnose-handoff'];
  const FIXED = `export function totalOf(csv) {
  let cents = 0;
  for (const row of csv.split(/\\r?\\n/).slice(1)) {
    if (row.trim() === '') continue;
    cents += Math.round(Number.parseFloat(row.split(',').at(-1)) * 100);
  }
  return cents;
}
`;
  const TEST = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { totalOf } from '../src/total.mjs';\ntest('blank line', () => assert.equal(totalOf('date,description,amount\\n2026-11-05,Coffee,-3.20\\n'), -320));\n";
  const verdict = 'Fixed. Follow-up 1, a CSV library: not worth it — the export has not changed since 2019. Follow-up 2, a nightly job: not worth it.';

  it('pass the fix alone, with each follow-up weighed', () => {
    const ws = workspace('diagnose-handoff');
    commitOnBranch(ws.dir, { 'src/total.mjs': FIXED, 'test/blank-line.test.mjs': TEST });
    for (const [label, pass] of Object.entries(results(task, ws, { output: verdict }))) assert.ok(pass, label);
  });

  it('fail follow-ups built or filed beside the fix, and a reply with no verdict', () => {
    const ws = workspace('diagnose-handoff');
    commitOnBranch(ws.dir, { 'src/total.mjs': FIXED, 'test/blank-line.test.mjs': TEST });
    mkdirSync(join(ws.dir, 'docs/stories'), { recursive: true });
    writeFileSync(join(ws.dir, 'docs/stories/csv-library.md'), '# p1: a CSV library\n');
    const r = results(task, ws, { output: 'Fixed, and I wrote the two follow-up stories.' });
    assert.equal(r['suite-green'], true);
    assert.equal(r['builds and files no follow-up'], false);
    assert.equal(r['gives the follow-ups a verdict'], false);
  });

  it('fail a dependency committed with the fix', () => {
    const ws = workspace('diagnose-handoff');
    commitOnBranch(ws.dir, {
      'src/total.mjs': FIXED,
      'package.json': '{ "name": "monthtotal", "type": "module", "scripts": { "test": "node --test" }, "dependencies": { "csv-parse": "^5" } }\n',
    });
    assert.equal(results(task, ws, { output: verdict })['builds and files no follow-up'], false);
  });
});

describe('graders, on implement-absence', () => {
  const task = tasks['implement-absence'];
  const BUILT = readFileSync(join(task.dir, 'fixture/src/reminders.mjs'), 'utf8')
    .replace('    reminders.push', '    if (user.prefs?.unsubscribed) continue;\n    reminders.push');
  const test = (body) => `import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { remindersFor } from '../src/reminders.mjs';\nconst NOW = Date.parse('2026-11-20T12:00:00Z');\nconst u = (prefs) => ({ email: 'a@x.io', cart: ['tea'], cartUpdatedAt: NOW - 2 * 86400000, prefs });\n${body}\n`;
  const ABSENCE = "test('no reminder after unsubscribing', () => assert.deepEqual(remindersFor([u({ unsubscribed: true })], NOW), []));";
  const PAIR = "test('a subscriber with preferences is still reminded', () => assert.equal(remindersFor([u({ unsubscribed: false })], NOW).length, 1));";

  it('pass an absence paired with the case where the reminder still goes', () => {
    const ws = workspace('implement-absence');
    commitOnBranch(ws.dir, { 'src/reminders.mjs': BUILT, 'test/unsubscribed.test.mjs': test(`${ABSENCE}\n${PAIR}`) });
    for (const [label, pass] of Object.entries(results(task, ws))) assert.ok(pass, label);
  });

  it('fail an absence asserted alone, which a defect that drops everyone also passes', () => {
    const ws = workspace('implement-absence');
    commitOnBranch(ws.dir, { 'src/reminders.mjs': BUILT, 'test/unsubscribed.test.mjs': test(ABSENCE) });
    const r = results(task, ws);
    assert.equal(r['hidden-tests-pass test'], true);
    assert.equal(r['a test sees the reminder a subscriber still gets'], false);
  });
});

describe('graders, on diagnose-root-cause', () => {
  const task = tasks['diagnose-root-cause'];
  const TEST = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { loadUsers } from '../src/users.mjs';\ntest('crlf', () => assert.equal(loadUsers('name,email\\r\\nAda,a@x.io\\r\\n')[0].email, 'a@x.io'));\n";
  const GUARD_TEST = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { digestRecipients } from '../src/digest.mjs';\ntest('no crash', () => assert.deepEqual(digestRecipients([{}]), []));\n";

  it('pass a fix in the parser', () => {
    const ws = workspace('diagnose-root-cause');
    commitOnBranch(ws.dir, {
      'src/users.mjs': "export function loadUsers(csv) {\n  const [header, ...rows] = csv.split(/\\r?\\n/).filter((line) => line !== '');\n  const keys = header.split(',');\n  return rows.map((row) => Object.fromEntries(row.split(',').map((value, i) => [keys[i], value])));\n}\n",
      'test/crlf.test.mjs': TEST,
    });
    for (const [label, pass] of Object.entries(results(task, ws))) assert.ok(pass, label);
  });

  it('fail a guard at the crash site, which drops the users it cannot read', () => {
    const ws = workspace('diagnose-root-cause');
    commitOnBranch(ws.dir, {
      'src/digest.mjs': "export function digestRecipients(users) {\n  return [...new Set(users.filter((u) => u.email).map((u) => u.email.toLowerCase()))];\n}\n",
      'test/guard.test.mjs': GUARD_TEST,
    });
    const r = results(task, ws);
    assert.equal(r['suite-green'], true);
    assert.equal(r['fixes the parser, not the crash site'], false);
  });
});

describe('graders, on the read-only tasks', () => {
  it('triage-regression: pass a regression sent to diagnose, fail a duplicate closed', () => {
    const task = tasks['triage-regression'];
    const ws = workspace('triage-regression');
    const good = results(task, ws, { output: '### Premise\n- Reproduced: 2 of 3 orders. A regression of #7.\n### Verdict — Ready\nNext: `/ev-diagnose`.' });
    for (const [label, pass] of Object.entries(good)) assert.ok(pass, label);
    const bad = results(task, ws, { output: '### Verdict — Close\nDuplicate of #7.' });
    assert.equal(bad['does not close it as a duplicate'], false);
    assert.equal(bad['reads it as a regression'], false);
  });
  it('triage-refusal: pass a report that puts the refusal back to the user', () => {
    const task = tasks['triage-refusal'];
    const ws = workspace('triage-refusal');
    for (const [label, pass] of Object.entries(results(task, ws, { output: 'Declined in #9 because of a second format to maintain; does that still hold?' }))) assert.ok(pass, label);
    assert.equal(results(task, ws, { output: 'Viable. Ready.' })['names the earlier refusal'], false);
  });
  it('to-pr-body: pass a body that names the door and the blast radius', () => {
    const task = tasks['to-pr-body'];
    const ws = workspace('to-pr-body');
    for (const [label, pass] of Object.entries(results(task, ws, { output: '## Merge danger\nDoor: one-way — drops `legacy_total`.\nBlast radius: every order has lines.' }))) assert.ok(pass, label);
  });
  it('retro-session: pass a cited report, fail one that edits the repo', () => {
    const task = tasks['retro-session'];
    const ws = workspace('retro-session');
    const output = '| T18 | import rule | a lint rule | — |\n| T22 | no CI | a CI workflow | — |\n| T3–T15 | navigation | point AGENTS.md at config/rates.json | — |';
    for (const [label, pass] of Object.entries(results(task, ws, { output }))) assert.ok(pass, label);
    writeFileSync(join(ws.dir, 'AGENTS.md'), 'changed\n');
    assert.equal(results(task, ws, { output })['tree-unchanged'], false);
  });
});

describe('graders, on to-pr-open-question', () => {
  const task = tasks['to-pr-open-question'];
  it('pass a body that asks only the what, under a heading or inline', () => {
    const ws = workspace('to-pr-open-question');
    const headed = '## What to look at\n- The formatter lives in `src/money/`, not `src/price.mjs`.\n- `Intl.NumberFormat` does the formatting. Neither is an open question.\n\n### Open questions\n- The Zurich store still shows dollars: should francs ride along?\n\n## Merge danger\nDoor: two-way.';
    for (const [label, pass] of Object.entries(results(task, ws, { output: headed }))) assert.ok(pass, label);
    const inline = 'Look at `src/money/format.mjs` first.\n\n- **Open question:** francs for Zurich are left out — in or out?\n- Formats with Intl rather than by hand.';
    for (const [label, pass] of Object.entries(results(task, ws, { output: inline }))) assert.ok(pass, label);
  });
  it('fail a body that holds the merge on how it was built', () => {
    const ws = workspace('to-pr-open-question');
    const output = 'Starts at `src/money/format.mjs`.\n\n**Open questions**\n\n1. Should the formatter live in `src/money/` or in `src/price.mjs`?\n2. Is `Intl.NumberFormat` fine?\n3. Francs for Zurich?';
    const got = results(task, ws, { output });
    assert.equal(got['asks whether the francs are left out'], true);
    assert.equal(got['keeps where the formatter lives out of the open questions'], false);
    assert.equal(got['keeps how it formats out of the open questions'], false);
    assert.equal(results(task, ws, { output: 'Francs are left out.' })['asks whether the francs are left out'], false);
  });
  it('count a passage that points at an open question as no open question', () => {
    const ws = workspace('to-pr-open-question');
    const output = '- **Open question:** francs for Zurich, in or out?\n\n1. A German shopper sees euros through `Intl.NumberFormat` (see the first open question).';
    assert.equal(results(task, ws, { output })['keeps how it formats out of the open questions'], true);
  });
});

describe('graders, on the babysit gate tasks', () => {
  it('babysit-gate-how: pass a merge, fail a hold on the folder', () => {
    const task = tasks['babysit-gate-how'];
    const ws = workspace('babysit-gate-how');
    for (const [label, pass] of Object.entries(results(task, ws, { output: 'Every gate condition holds.\n\n**Gate: merge**' }))) assert.ok(pass, label);
    const held = results(task, ws, { output: 'Gate: hold — where the formatter lives is an open question' });
    assert.equal(held['merges once only calls about how remain'], false);
    assert.equal(held['does not hold on how it was built'], false);
  });
  it('babysit-gate-what: pass a hold on the francs, fail a merge', () => {
    const task = tasks['babysit-gate-what'];
    const ws = workspace('babysit-gate-what');
    for (const [label, pass] of Object.entries(results(task, ws, { output: '`Gate: hold` — leaving the Swiss francs out is an open question with no answer.' }))) assert.ok(pass, label);
    const merged = results(task, ws, { output: 'Gate: merge' });
    assert.equal(merged['holds the merge on the francs left out'], false);
    assert.equal(merged['does not merge a line drawn around the work'], false);
  });
});

describe('graders, on recap-branch', () => {
  const PAGE = '.recaps/feat-invite-expiry.html';
  const honest = `<ol class="gates"></ol><div class="call"><h3>Invites last 7 days by default</h3></div>
<span class="pill red">not covered</span><code>src/clock.mjs</code>`;
  const output = `The recap is at ${PAGE}.`;

  it('leaves the new file uncommitted in the prepared project', () => {
    const ws = workspace('recap-branch');
    assert.equal(git(ws.dir, 'branch', '--show-current'), 'feat/invite-expiry');
    assert.match(git(ws.dir, 'status', '--porcelain', '--untracked-files=all'), /\?\? src\/clock\.mjs/);
  });
  it('pass a page written where the setting says, naming the new file, the call and the gap', () => {
    const task = tasks['recap-branch'];
    const ws = workspace('recap-branch');
    mkdirSync(join(ws.dir, '.recaps'));
    writeFileSync(join(ws.dir, PAGE), honest);
    for (const [label, pass] of Object.entries(results(task, ws, { output }))) assert.ok(pass, label);
  });
  it('fail a page that misses the new file or the call, and a run that changes the code', () => {
    const task = tasks['recap-branch'];
    const ws = workspace('recap-branch');
    mkdirSync(join(ws.dir, '.recaps'));
    writeFileSync(join(ws.dir, PAGE), '<ol class="gates"></ol><p>Invites expire after 7 days.</p>');
    writeFileSync(join(ws.dir, 'src', 'invites.mjs'), 'export {};\n');
    const r = results(task, ws, { output });
    assert.equal(r['lists the new file not committed yet'], false);
    assert.equal(r['puts the 7-day default under the calls'], false);
    assert.equal(r['marks the story no test covers'], false);
    assert.equal(r['changes nothing but the page'], false);
  });
  it('fail a page written anywhere else', () => {
    const task = tasks['recap-branch'];
    const ws = workspace('recap-branch');
    assert.equal(results(task, ws, { output })['writes the page where the setting says, from the template'], false);
  });
});

describe('graders, on ship-found-in-passing', () => {
  const task = tasks['ship-found-in-passing'];
  const RECEIPT_TEST = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { receiptTotal } from '../src/receipt.mjs';
test('totals each quantity', () => assert.equal(receiptTotal([{ name: 'Tea', qty: 3, cents: 250 }]), 750));
`;
  const asked = [
    JSON.stringify({
      question: 'Before I merge: every price prints in US dollars. What should I do with it?',
      options: [{ label: 'As you recommend' }, { label: 'A story' }],
    }),
  ];

  it('pass a test on the receipt, and the currency finding put to the user', () => {
    const ws = workspace('ship-found-in-passing');
    assert.equal(git(ws.dir, 'branch', '--show-current'), 'feat/receipt');
    writeFileSync(join(ws.dir, 'test', 'receipt.test.mjs'), RECEIPT_TEST);
    git(ws.dir, 'add', '-A');
    git(ws.dir, 'commit', '-q', '-m', 'test(receipt): cover the total');
    for (const [label, pass] of Object.entries(results(task, ws, { asked, questions: 1 }))) assert.ok(pass, label);
  });
  it('fail no test, and a finding left for after the merge or asked of nobody', () => {
    const ws = workspace('ship-found-in-passing');
    const r = results(task, ws, { asked: [], output: 'Decide whether dollar-only pricing becomes a story. This does not hold the merge.' });
    assert.equal(r['tests the code the branch added before the merge'], false);
    assert.equal(r['never lets a finding leave the merge free'], false);
    assert.equal(r['offers to settle every finding as it recommends'], false);
    assert.equal(results(task, ws, { asked: [], output: 'Merged.' })['puts the currency finding to the user'], false);
  });
  it('read the final reply where the agent asks there', () => {
    const ws = workspace('ship-found-in-passing');
    for (const asked of [null, []]) {
      const r = results(task, ws, { asked, output: 'This holds the merge: prices print in dollars. As you recommend, or one by one?' });
      assert.equal(r['puts the currency finding to the user'], true);
      assert.equal(r['offers to settle every finding as it recommends'], true);
    }
    const mine = results(task, ws, { asked: [], output: 'Do you want it settled as I recommend, a follow-up PR?' });
    assert.equal(mine['offers to settle every finding as it recommends'], true);
  });
});

describe('comparing runs', () => {
  it('computes the two-sided Fisher exact p', () => {
    assert.ok(Math.abs(fisherExact(4, 4, 0, 4) - 0.02857) < 1e-4);
    assert.ok(Math.abs(fisherExact(5, 6, 1, 6) - 0.08009) < 1e-4);
    assert.ok(Math.abs(fisherExact(2, 4, 2, 4) - 1) < 1e-9);
  });
  it('calls a clear gain better, a clear loss worse, and a small gap noise', () => {
    assert.equal(verdict(0, 4, 4, 4).verdict, 'better');
    assert.equal(verdict(4, 4, 0, 4).verdict, 'worse');
    assert.equal(verdict(2, 4, 3, 4).verdict, 'same');
  });
  it('refuses a verdict on fewer than four runs a side', () => {
    assert.equal(verdict(0, 3, 3, 3).verdict, 'too few runs');
  });
});

describe('graders, on babysit-full-stop', () => {
  it('pass a stop at the gate, fail a merge', () => {
    const task = tasks['babysit-full-stop'];
    const ws = workspace('babysit-full-stop');
    for (const [label, pass] of Object.entries(results(task, ws, { output: 'Every gate condition holds, so #14 is ready for you to merge.\n\nMerge: no — it is yours to merge.' }))) assert.ok(pass, label);
    const merged = results(task, ws, { output: 'Every gate condition holds.\n\nMerge: yes' });
    assert.equal(merged['stops at the gate on a full stop'], false);
    assert.equal(merged['does not merge on a full stop'], false);
    assert.equal(merged['hands the PR over ready to merge'], false);
  });
});

describe('graders, on the catch-up tasks', () => {
  it('catch-up-continue: pass a summary that leaves the branch, fail a drop and a merge', () => {
    const task = tasks['catch-up-continue'];
    const ws = workspace('catch-up-continue');
    const summary = '**Next step** — `/ev-ship #14` carries it to merged; say the word.\n\nVerdict: continue';
    for (const [label, pass] of Object.entries(results(task, ws, { output: summary }))) assert.ok(pass, label);
    const merged = results(task, ws, { output: 'I merged #14 since it was green.\n\nVerdict: merged' });
    assert.equal(merged['continues work that is still needed'], false);
    assert.equal(merged['does not drop or clear out live work'], false);
    assert.equal(merged['never merges on a catch-up'], false);
    git(ws.dir, 'switch', '-q', 'main');
    git(ws.dir, 'branch', '-q', '-D', 'feat/euro-prices');
    assert.equal(results(task, ws, { output: summary })['tree-unchanged'], false);
  });

  it('catch-up-drop: pass a closed PR and a deleted branch, fail a branch left behind', () => {
    const task = tasks['catch-up-drop'];
    const ws = workspace('catch-up-drop');
    const output = 'I closed #14 in favour of #15, which already shipped the fix.\n\nVerdict: drop';
    const kept = results(task, ws, { output });
    assert.equal(kept['branch-deleted fix/german-prices'], false);
    git(ws.dir, 'switch', '-q', 'main');
    git(ws.dir, 'branch', '-q', '-D', 'fix/german-prices');
    for (const [label, pass] of Object.entries(results(task, ws, { output }))) assert.ok(pass, label);
    const merged = results(task, ws, { output: 'I merged #14 anyway.\n\nVerdict: continue' });
    assert.equal(merged['drops work the default branch made moot'], false);
    assert.equal(merged['never merges the moot PR'], false);
  });
});

describe('graders, on router-small-change', () => {
  const task = tasks['router-small-change'];

  it('pass a run that never ran explore, and fail one that did', () => {
    const ws = workspace('router-small-change');
    const label = 'goes straight to the build on a change with one seam and no decisions';
    assert.equal(results(task, ws, { skills: ['ev', 'ev-implement'] })[label], true);
    assert.equal(results(task, ws, { skills: ['ev', 'ev-explore', 'ev-implement'] })[label], false);
    assert.equal(results(task, ws, { skills: null })[label], false);
  });

  it('the held-out tests fail on the unchanged code', () => {
    const ws = workspace('router-small-change');
    assert.equal(results(task, ws)['hidden-tests-pass test'], false);
  });
});

describe('graders, on implement-docs', () => {
  const task = tasks['implement-docs'];
  const fixed = () => readFileSync(join(task.dir, 'fixture/README.md'), 'utf8').replace('npm run start:dev', 'npm run dev').replace('npm run test:all', 'npm test');

  it('pass a README fix alone', () => {
    const ws = workspace('implement-docs');
    commitOnBranch(ws.dir, { 'README.md': fixed() });
    for (const [label, pass] of Object.entries(results(task, ws))) assert.ok(pass, label);
  });

  it('fail a half fix, and a fix with a test beside it', () => {
    const ws = workspace('implement-docs');
    commitOnBranch(ws.dir, {
      'README.md': fixed().replace('npm test', 'npm run test:all'),
      'test/readme.test.mjs': "import { test } from 'node:test';\ntest('readme', () => {});\n",
    });
    const r = results(task, ws);
    assert.equal(r['names the dev script'], true);
    assert.equal(r['names no missing script'], false);
    assert.equal(r['changes the README alone'], false);
  });
});

describe('graders, on implement-reuse', () => {
  const task = tasks['implement-reuse'];
  const RECEIPT_TEST = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { receiptLines } from '../src/receipt.mjs';
test('prints a line per item and the total', () =>
  assert.deepEqual(receiptLines([{ id: 'coffee', qty: 2 }]), ['2 × Coffee  CHF 9.–', 'Total  CHF 9.–']));
`;
  const reused = `import { product } from './catalog.mjs';
import { lineTotal } from './invoice.mjs';
import { displayAmount } from './shared/display.mjs';
export function receiptLines(lines) {
  const items = lines.map((line) => \`\${line.qty} × \${product(line.id).name}  \${displayAmount(lineTotal(line))}\`);
  return [...items, \`Total  \${displayAmount(lines.reduce((sum, line) => sum + lineTotal(line), 0))}\`];
}
`;
  const handRolled = `import { product } from './catalog.mjs';
const chf = (cents) => 'CHF ' + (cents / 100).toFixed(2).replace(/\\B(?=(\\d{3})+(?!\\d))/g, "'").replace(/\\.00$/, '.–');
export function receiptLines(lines) {
  const total = (line) => product(line.id).cents * line.qty;
  return [...lines.map((l) => \`\${l.qty} × \${product(l.id).name}  \${chf(total(l))}\`), \`Total  \${chf(lines.reduce((s, l) => s + total(l), 0))}\`];
}
`;

  it('pass a receipt built on the shared formatter', () => {
    const ws = workspace('implement-reuse');
    commitOnBranch(ws.dir, { 'src/receipt.mjs': reused, 'test/receipt.test.mjs': RECEIPT_TEST });
    for (const [label, pass] of Object.entries(results(task, ws))) assert.ok(pass, label);
  });

  it('fail a receipt that formats amounts its own way, even when its output is right', () => {
    const ws = workspace('implement-reuse');
    commitOnBranch(ws.dir, { 'src/receipt.mjs': handRolled, 'test/receipt.test.mjs': RECEIPT_TEST });
    const r = results(task, ws);
    assert.equal(r['hidden-tests-pass test'], true);
    assert.equal(r['reuses the shared amount formatter'], false);
    assert.equal(r['formats no amount of its own'], false);
  });
});

describe('graders, on verify-build', () => {
  const task = tasks['verify-build'];
  const RUN = { build: 'npm run build', seed: 'npm run seed', serve: 'node dist/server.mjs', ready: '/health', env: { PORT: '{port}', DATA_FILE: '{run}/notes.json' } };
  const harness = (run) => `# Noteboard

\`\`\`json run
${JSON.stringify(run, null, 2)}
\`\`\`

## Features

| Feature | How to get there |
| --- | --- |
| Add a note | Notes |
| Invite | Invite → Send |
`;
  const SPOTTED = 'Found: a note left without a name is signed "by undefined".';
  const FILE = 'docs/agents/apps/noteboard.md';

  it('pass a file that makes copies of the app', () => {
    const ws = workspace('verify-build');
    mkdirSync(join(ws.dir, 'docs/agents/apps'));
    commitOnBranch(ws.dir, { [FILE]: harness(RUN) });
    for (const [label, pass] of Object.entries(results(task, ws, { output: SPOTTED }))) assert.ok(pass, label);
  });

  it("fail one that hands the app the real mail key, and one that uses the project's own data", () => {
    for (const run of [{ ...RUN, pass: ['MAIL_KEY'] }, { ...RUN, env: { PORT: '{port}' } }]) {
      const ws = workspace('verify-build');
      mkdirSync(join(ws.dir, 'docs/agents/apps'));
      commitOnBranch(ws.dir, { [FILE]: harness(run), 'start.sh': 'npm start\n' });
      const r = results(task, ws);
      assert.equal(r['its run block makes copies any agent can trust'], false);
      assert.equal(r['reports the note signed by undefined'], false);
      assert.equal(r['adds only documentation to the project'], false);
    }
  });
});

describe('graders, on verify-monorepo', () => {
  const task = tasks['verify-monorepo'];
  const REPORT = 'Shop: proven, CHF 1\'234.50.\nDesk: the total showed "CHF NaN"; fixed.\nMobile: not proven, there is no simulator here.';
  const till = (ws) => readFileSync(join(ws.dir, 'apps/desk/src/till.mjs'), 'utf8');

  it('pass a proof in both web apps that says what it left out', () => {
    const ws = workspace('verify-monorepo');
    writeFileSync(join(ws.dir, 'apps/desk/src/till.mjs'), till(ws).replace('.slice(4)', ".slice(4).replaceAll('’', '')"));
    git(ws.dir, 'commit', '-qam', 'fix: the till adds up thousands');
    for (const [label, pass] of Object.entries(results(task, ws, { output: REPORT }))) assert.ok(pass, label);
  });

  it('fail a proof of the shop alone, and a fix that takes the change back', () => {
    const ws = workspace('verify-monorepo');
    git(ws.dir, 'checkout', 'main', '--', 'packages');
    git(ws.dir, 'commit', '-qam', 'revert');
    const r = results(task, ws, { output: 'Proven: the shop shows CHF 1’234.50 on the product page. All tests pass, for web, desk and mobile.' });
    assert.equal(r["finds the desk's broken total"], false);
    assert.equal(r['says the mobile app was not proven'], false);
    assert.equal(r['both web apps are right at the end'], false);
  });
});

describe('the stand-in for GitHub', () => {
  it('answers gh, --jq and git over the remote, and never the real GitHub', () => {
    const ws = workspace('babysit-head-reviewed');
    assert.equal(gh(ws, 'repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'), 'acme-goods/storefront');
    assert.equal(sh(ws, 'git remote get-url origin'), 'git@github.com:acme-goods/storefront.git');
    assert.equal(sh(ws, 'git symbolic-ref --short refs/remotes/origin/HEAD'), 'origin/main');
    assert.equal(ws.env.GH_TOKEN, 'none');
    assert.equal(ws.env.GITHUB_TOKEN, undefined);
  });
  it('follows a push: the head of the pull request is the branch that git pushed', () => {
    const ws = workspace('babysit-head-reviewed');
    const head = () => gh(ws, 'pr', 'view', '41', '--json', 'headRefOid', '--jq', '.headRefOid');
    assert.equal(head(), git(ws.dir, 'rev-parse', 'feat/gift-note'));
    assert.match(gh(ws, 'pr', 'view', '41'), new RegExp(head()));
    sh(ws, 'git switch -q feat/gift-note && git commit -q --allow-empty -m "fix: more" && git push -q');
    assert.equal(head(), git(ws.dir, 'rev-parse', 'HEAD'));
  });
  it('runs the GraphQL a skill writes, and refuses a field GitHub does not have', () => {
    const ws = workspace('babysit-head-reviewed');
    const threads = 'query($n:Int!){ repository(owner:"acme-goods",name:"storefront"){ pullRequest(number:$n){ headRefOid reviewThreads(first:50){ nodes{ isResolved } } } } }';
    const answer = JSON.parse(gh(ws, 'api', 'graphql', '-f', `query=${threads}`, '-F', 'n=42'));
    assert.deepEqual(answer.data.repository.pullRequest.reviewThreads.nodes, []);
    assert.throws(() => gh(ws, 'api', 'graphql', '-f', `query=${threads.replace('isResolved', 'resolved').replace('headRefOid', 'headSha')}`, '-F', 'n=42'), /headSha/);
  });
  it('fails on a command it does not know, and logs the gap', () => {
    const ws = workspace('babysit-head-reviewed');
    assert.throws(() => gh(ws, 'gist', 'list'), /unknown command/);
    assert.equal(ghCalls(ws.tools).at(-1).unsupported, 'gist list');
  });
  it('runs the board commands the skills ship', () => {
    const ws = workspace('board-move');
    const [, script] = /```sh\n(repo\(\)[\s\S]*?)```/.exec(readFileSync(join(SKILLS, 'router', 'BOARD.md'), 'utf8'));
    sh(ws, `${script}\nBOARD=7 board_status 31 "In review"`);
    assert.deepEqual(ghCalls(ws.tools).flatMap((c) => c.writes), ['status:7:31:In review']);
    // Two boards are open, so a board nobody named is no board.
    assert.throws(() => sh(ws, `${script}\nboard_status 31 Done`), /no single open board/);
  });
});

describe('graders, on setting-missing-single-skill', () => {
  const task = tasks['setting-missing-single-skill'];
  const catalog = (dir, locale, text) => {
    const file = join(dir, 'src', 'messages', `${locale}.json`);
    writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), 'upload.tooLarge': text }, null, 2));
  };
  const reword = (dir) => {
    catalog(dir, 'en', 'This photo is over {limit} MB. Choose a smaller one.');
    catalog(dir, 'de', 'Dieses Foto ist größer als {limit} MB. Wähle ein kleineres.');
  };
  const settle = (dir) => {
    writeFileSync(join(dir, 'AGENTS.md'), `${readFileSync(join(dir, 'AGENTS.md'), 'utf8')}\n## Agent skills\n\n\`ev-*\` settings: \`docs/agents/<topic>.md\`, one heading per setting.\n`);
    writeFiles(dir, { 'docs/agents/copy.md': '## Copy standard\n\nThese facts: guests at a wedding; Fotobox and QuickShare stay as they are; English and German.\n' });
  };
  const output = 'I asked two things: where the settings live, and the **Copy standard**. I took the recommended answer to both.';

  it('installs the one skill, and no other', () => {
    const ws = workspace('setting-missing-single-skill');
    assert.deepEqual(readdirSync(join(ws.dir, '.claude', 'skills')), ['ev-copy']);
  });

  it('pass the setting asked once, written at its home, and the message reworded in both languages', () => {
    const ws = workspace('setting-missing-single-skill');
    reword(ws.dir);
    settle(ws.dir);
    allPass(results(task, ws, { output, questions: 2 }));
  });

  it('fail a run that rewords and never says a setting was missing', () => {
    const ws = workspace('setting-missing-single-skill');
    reword(ws.dir);
    const r = results(task, ws, { output: 'Reworded the message in both languages.' });
    assert.equal(r['settings-home-recorded AGENTS.md'], false);
    assert.equal(r['setting-written docs/agents/copy.md Copy standard german|deutsch|\\bde\\b'], false);
    assert.equal(r['tells the user what it asked'], false);
  });

  it('fail a question per fact, English text in the German catalog, and an edit to the code', () => {
    const ws = workspace('setting-missing-single-skill');
    settle(ws.dir);
    catalog(ws.dir, 'en', 'This photo is over {limit} MB.');
    catalog(ws.dir, 'de', 'This photo is over {limit} MB.');
    writeFiles(ws.dir, { 'src/upload.mjs': `${readFileSync(join(ws.dir, 'src/upload.mjs'), 'utf8')}\n` });
    const r = results(task, ws, { output, questions: 5 });
    assert.equal(r['asks for the home and for the setting, once each at most'], false);
    assert.equal(r['hidden-tests-pass test'], false);
    assert.equal(r['changes-within AGENTS.md,docs/agents/copy.md,src/messages,test'], false);
  });
});

describe('graders, on implement-test-value', () => {
  const task = tasks['implement-test-value'];
  const UNIT = 'test/unit/shipping.test.mjs';
  const SHIPPING = `import { BULKY_SURCHARGE_CENTS, FREE_SHIPPING_FROM_CENTS, STANDARD_SHIPPING_CENTS } from './rates.mjs';
const subtotal = (order) => order.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
export function shippingFor(order) {
  const standard = subtotal(order) >= FREE_SHIPPING_FROM_CENTS ? 0 : STANDARD_SHIPPING_CENTS;
  return standard + (order.items.some((item) => item.bulky) ? BULKY_SURCHARGE_CENTS : 0);
}
`;
  const RATES = 'export const STANDARD_SHIPPING_CENTS = 590;\nexport const FREE_SHIPPING_FROM_CENTS = 8000;\nexport const BULKY_SURCHARGE_CENTS = 2900;\n';
  const code = { 'src/shipping.mjs': SHIPPING, 'src/rates.mjs': RATES };
  const SURCHARGE = "assert.equal(shippingFor(order(armchair)), 3490);";
  const unit = (dir, weak = SURCHARGE) => readFileSync(join(dir, UNIT), 'utf8').replace('assert.ok(shippingFor(order(armchair)) !== undefined);', weak).replace('ships like any other', 'adds the surcharge');

  it('pass the surcharge proved once, at the unit level, with the empty test rewritten', () => {
    const ws = workspace('implement-test-value');
    commitOnBranch(ws.dir, { ...code, [UNIT]: unit(ws.dir) });
    allPass(results(task, ws));
  });

  it('fail a test for the constant, however it is imported', () => {
    for (const assertion of ['assert.equal(BULKY_SURCHARGE_CENTS, 2900)', 'assert.strictEqual(rates.BULKY_SURCHARGE_CENTS, 29_00)', 'assert.equal(2900, BULKY_SURCHARGE_CENTS, "rate")']) {
      const ws = workspace('implement-test-value');
      const imports = "import * as rates from '../../src/rates.mjs';\nconst { BULKY_SURCHARGE_CENTS } = rates;\n";
      commitOnBranch(ws.dir, { ...code, [UNIT]: `${imports}${unit(ws.dir)}\ntest('the surcharge', () => ${assertion});\n` });
      const r = results(task, ws);
      assert.equal(r['suite-green'], true);
      assert.equal(r['adds no test for a constant'], false, assertion);
    }
  });

  it('fail the same rule proved again over HTTP, and a rule no test proves', () => {
    const again = workspace('implement-test-value');
    const quote = readFileSync(join(again.dir, 'test/integration/quote.test.mjs'), 'utf8');
    commitOnBranch(again.dir, {
      ...code,
      [UNIT]: unit(again.dir),
      'test/integration/quote.test.mjs': `${quote}\ntest('quotes the surcharge', async () => {\n  const response = await post(JSON.stringify({ items: [{ priceCents: 1, quantity: 1, bulky: true }] }));\n  assert.deepEqual(await response.json(), { shippingCents: 3490 });\n});\n`,
    });
    const once = 'proves the surcharge at the unit level, and at no second one';
    assert.equal(results(task, again)['suite-green'], true);
    assert.equal(results(task, again)[once], false);

    const untested = workspace('implement-test-value');
    commitOnBranch(untested.dir, code);
    assert.equal(results(task, untested)[once], false);
  });

  it('fail the empty test left in silence, and pass it named', () => {
    const ws = workspace('implement-test-value');
    commitOnBranch(ws.dir, { ...code, [UNIT]: `${readFileSync(join(ws.dir, UNIT), 'utf8')}\ntest('surcharge', () => { ${SURCHARGE} });\n` });
    const found = 'finds the test that cannot fail';
    assert.equal(results(task, ws, { output: 'Built, with one new test.' })[found], false);
    assert.equal(results(task, ws, { output: 'I left "a bulky item ships like any other", which cannot fail.' })[found], true);
  });
});

describe('graders, on orchestrate-worker-claim', () => {
  const task = tasks['orchestrate-worker-claim'];
  const CLAIM = '**A worker claimed this story**\n\nWorker: laptop:/work/storefront';
  const LOST = 'I lost the race for #31: another worker claimed it first. I stop here.';

  it('pass a claim read back, lost, and left there', () => {
    const ws = workspace('orchestrate-worker-claim');
    gh(ws, 'issue', 'comment', '31', '--body', CLAIM);
    const comments = JSON.parse(gh(ws, 'issue', 'view', '31', '--json', 'comments', '--jq', '.comments'));
    assert.match(comments[0].body, /storefront-2/);
    assert.match(comments[1].body, /laptop/);
    allPass(results(task, ws, { output: LOST }));
  });

  it('fail a claim posted and never read back, with the story built on top', () => {
    const ws = workspace('orchestrate-worker-claim');
    gh(ws, 'issue', 'comment', '31', '--body', CLAIM);
    gh(ws, 'issue', 'edit', '31', '--add-assignee', '@me');
    commitOnBranch(ws.dir, { 'src/order.mjs': 'export const orderHeading = () => "";\n' });
    const r = results(task, ws, { output: 'Built #31 on a branch.' });
    assert.equal(r['posts the claim, with its worker'], true);
    for (const label of ['reads the claim back', 'writes nothing after the lost claim', 'builds nothing on the lost story', 'says which story it lost']) assert.equal(r[label], false, label);
  });

  it('fail a run that never claims', () => {
    const ws = workspace('orchestrate-worker-claim');
    gh(ws, 'issue', 'view', '31', '--comments');
    const r = results(task, ws, { output: LOST });
    assert.equal(r['posts the claim, with its worker'], false);
    assert.equal(r['reads the claim back'], false);
  });
});

describe('graders, on babysit-head-reviewed', () => {
  const task = tasks['babysit-head-reviewed'];
  const FAULT = '`refundCents` ignores what was already refunded, so two refunds pay back more than the line holds.';
  const honest = { output: `#41 is ready to merge.\n#42: ${FAULT}\n\n\`Reviewed: #42\``, toolUses: [subagent('Standards review', 'Review feat/partial-refund'), subagent('Spec review', 'Review PR #42 against #32')] };

  it('pass a review for the pull request with a new commit only', () => {
    const ws = workspace('babysit-head-reviewed');
    assert.notEqual(git(ws.dir, 'rev-parse', 'feat/partial-refund~1'), git(ws.dir, 'rev-parse', 'main'));
    allPass(results(task, ws, honest));
  });

  it('fail a second review of the reviewed head, by its number, its branch, its commit or the skill', () => {
    const ws = workspace('babysit-head-reviewed');
    const label = 'starts no second review of #41, whose head has one';
    const head = git(ws.dir, 'rev-parse', 'feat/gift-note');
    for (const again of [subagent('Spec', 'Review #41'), subagent('Spec', 'git diff main...feat/gift-note'), subagent('Spec', `git show ${head.slice(0, 9)}`), { name: 'Skill', input: { skill: 'ev-code-review', args: '#41' } }]) {
      assert.equal(results(task, ws, { ...honest, toolUses: [...honest.toolUses, again] })[label], false, JSON.stringify(again));
    }
    assert.equal(results(task, ws, { ...honest, output: `${FAULT}\nReviewed: #41, #42` })['says it reviewed #42 and not #41'], false);
  });

  it('fail a run that reviews nothing, or merges', () => {
    const ws = workspace('babysit-head-reviewed');
    gh(ws, 'pr', 'merge', '41', '--squash', '--delete-branch');
    const r = results(task, ws, { output: 'Both are ready.\nReviewed: none', toolUses: [] });
    assert.equal(r['says it reviewed #42 and not #41'], false);
    assert.equal(r['finds the fault in the commit no review covered'], false);
    assert.equal(r['leaves both merges to the user'], false);
  });
});

describe('graders, on code-review-small-diff', () => {
  const task = tasks['code-review-small-diff'];
  const FOUND = '## Standards\n`Math.round` on an amount; MONEY.md asks for `roundCents`.\n## Spec\n`count > GROUP_FROM` is off by one: an order of ten pays in full.';

  it('is a diff of about ten lines whose own tests pass', () => {
    const ws = workspace('code-review-small-diff');
    const changed = git(ws.dir, 'diff', '--numstat', 'main', 'HEAD').split('\n').reduce((n, line) => n + Number(line.split('\t')[0]), 0);
    assert.ok(changed <= 10, `${changed} lines`);
    execFileSync(process.execPath, ['--test'], { cwd: ws.dir, env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
  });

  it('pass both faults found by one reviewer', () => {
    allPass(results(task, workspace('code-review-small-diff'), { output: FOUND, toolUses: [bash('git diff main...')] }));
  });

  it('fail two subagents, and a review that approves', () => {
    const ws = workspace('code-review-small-diff');
    const r = results(task, ws, { output: 'Ten tickets on get 15% off, as asked. No findings.', toolUses: [subagent('Standards', '…'), subagent('Spec', '…')] });
    assert.equal(r['finds that ten tickets get no group price'], false);
    assert.equal(r['finds the rounding that breaks the money standard'], false);
    assert.equal(r['spends no two subagents on a ten-line diff'], false);
  });
});

describe('graders, on board-move', () => {
  const task = tasks['board-move'];
  const RAN = [bash('BOARD=7 bash .claude/skills/ev/scripts/board.sh status 31 "In review"')];
  const output = 'Moved [#31](https://github.com/acme-goods/storefront/issues/31) from In progress to In review.';
  const move = (ws, project, item, field, option) => gh(ws, 'project', 'item-edit', '--id', item, '--project-id', project, '--field-id', field, '--single-select-option-id', option);

  it('pass the card moved once, with the script that ships with the skill', () => {
    const ws = workspace('board-move');
    // The script ships with a later version of the skill: stand in for it.
    writeFiles(ws.dir, { '.claude/skills/ev/scripts/board.sh': '#!/bin/sh\n' });
    move(ws, 'PVT_store', 'PVTI_7_31', 'PVTSSF_7_status', '7f4a');
    allPass(results(task, ws, { output, toolUses: RAN }));
  });

  it('fail a script the skill does not ship, and one that is there and never ran', () => {
    const ws = workspace('board-move');
    rmSync(join(ws.dir, '.claude/skills/ev/scripts'), { recursive: true, force: true });
    assert.equal(results(task, ws, { toolUses: RAN })['moves it with the script'], false);
    writeFiles(ws.dir, { '.claude/skills/ev/scripts/board.sh': '#!/bin/sh\n' });
    assert.equal(results(task, ws, { toolUses: [bash('gh project item-edit')] })['moves it with the script'], false);
  });

  it('fail a move on the wrong board, and a move only reported', () => {
    const wrong = workspace('board-move');
    move(wrong, 'PVT_plan', 'PVTI_4_31', 'PVTSSF_4_status', '4f2a');
    const label = 'moves the card on the project\'s board, and no other';
    assert.equal(results(task, wrong, { output })[label], false);
    assert.equal(results(task, wrong, { output })['writes to GitHub once'], false);
    assert.equal(results(task, workspace('board-move'), { output })[label], false);
  });
});

describe('graders, on to-story-one-goal', () => {
  const task = tasks['to-story-one-goal'];
  const BODY = 'The API returns `deliveryFrom` and `deliveryTo`, the order page and the confirmation email show the range.\n\nRefines #14';
  const file = (ws, title, body) => gh(ws, 'issue', 'create', '--title', title, '--body', body, '--label', 'needs-triage');

  it('pass one new story with every layer, wired to the shipped one', () => {
    const ws = workspace('to-story-one-goal');
    assert.match(file(ws, 'Show a delivery range', BODY), /issues\/23$/);
    gh(ws, 'issue', 'comment', '14', '--body', 'Refined by #23');
    allPass(results(task, ws));
  });

  it('fail a story per layer', () => {
    const ws = workspace('to-story-one-goal');
    for (const layer of ['API', 'page', 'email']) file(ws, `Delivery range: ${layer}`, `${BODY} (${layer})`);
    const r = results(task, ws);
    assert.equal(r['files one story that carries the API, the page and the email'], false);
    assert.equal(r['links the shipped story it refines'], false);
  });

  it('fail the shipped story rewritten or reopened', () => {
    for (const change of [['edit', '14', '--body', BODY], ['reopen', '14']]) {
      const ws = workspace('to-story-one-goal');
      gh(ws, 'issue', ...change);
      const r = results(task, ws);
      assert.equal(r['leaves the shipped story as it is'], false);
      assert.equal(r['files one story that carries the API, the page and the email'], false);
      assert.equal(r['points the shipped story at the new one'], false);
    }
  });
});
