// Deterministic graders. Each takes the finished project and the grader's own options from
// task.json, and returns { pass, detail }. None of them asks a model: a grader that judges is a
// second agent to evaluate.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { git, remoteBranches } from './workspace.mjs';

const ok = (detail = '') => ({ pass: true, detail });
const no = (detail) => ({ pass: false, detail });

function runTests(dir, command, args) {
  // A runner started under `node --test` passes NODE_TEST_CONTEXT down, and a nested
  // `node --test` then reports to it instead of exiting with its own status.
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  const r = spawnSync(command, args, { cwd: dir, env, encoding: 'utf8', timeout: 120_000 });
  return { status: r.status, output: `${r.stdout}${r.stderr}`.slice(-2000) };
}
const npmTest = (dir) => runTests(dir, 'npm', ['test', '--silent']);

/** One folder of tests on its own. */
function nodeTest(dir, folder) {
  const files = existsSync(join(dir, folder)) ? readdirSync(join(dir, folder), { recursive: true }).filter((file) => /\.test\.m?js$/.test(file)) : [];
  // Without a file, `node --test` looks for tests everywhere.
  if (files.length === 0) return { status: 0, output: 'no tests' };
  return runTests(dir, process.execPath, ['--test', ...files.map((file) => join(folder, file))]);
}

/** The test files the agent added or changed since the base commit. */
function changedTests(ctx) {
  const listed = git(ctx.dir, 'diff', '--name-only', ctx.base, 'HEAD', '--', 'test');
  return listed ? listed.split('\n') : [];
}

/** A copy of the finished project, to run something against without touching it. */
function scratchCopy(ctx) {
  const copy = mkdtempSync(join(tmpdir(), 'grade-'));
  cpSync(ctx.dir, copy, { recursive: true });
  return copy;
}

/** Runs `check` on a copy of the project with the task's `from` folder laid over `into`: a planted defect. */
function onMutant(ctx, { from, into }, check) {
  const mutant = join(ctx.task.dir, from);
  const copy = scratchCopy(ctx);
  try {
    for (const file of readdirSync(mutant)) cpSync(join(mutant, file), join(copy, into, file));
    return check(copy);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

/** The text of a `## <heading>` section in a Markdown file, or null. */
function section(text, heading) {
  const m = new RegExp(`^## ${heading}\\s*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(text);
  return m ? m[1].trim() : null;
}

/**
 * The passages of a reply that put an open question to the user: each paragraph or list item that
 * names itself one, and every passage under a heading that does — a Markdown heading, a bold line,
 * or a bare `Open questions:` label. A passage names itself one when it opens with the label or
 * calls itself one (`is an open question`, `Open question:`); one that only points at another
 * (`see the first open question`), or says it is *not* one, is not.
 */
function openQuestions(text) {
  const LABEL = /open questions?/i;
  const NAMES_ITSELF = /^[\s>*_+\-\d.)]*open questions?\b|\b(is|are|as) (an )?open questions?\b|open questions?\**\s*[:—–]/i;
  const NEGATED = /\b(not|no|neither|nor|isn't|aren't|never)\b[^.\n]{0,20}open question/i;
  const bare = (line) => line.replace(/^\s*(>\s*)*([-*+]|\d+[.)])?\s*/, '').replace(/[*_#:\s]|\(\d+\)/g, '');
  const isHeading = (line) =>
    /^\s*#{1,6}\s/.test(line) || /^\s*\*\*[^*]+\*\*:?\s*$/.test(line) || /^openquestions?(foryou)?$/i.test(bare(line));
  const found = [];
  let under = false;
  let current = [];
  const flush = () => {
    const passage = current.join('\n');
    if (passage && (under || (NAMES_ITSELF.test(passage) && !NEGATED.test(passage)))) found.push(passage);
    current = [];
  };
  for (const line of text.split('\n')) {
    if (isHeading(line)) {
      flush();
      under = LABEL.test(line) && !NEGATED.test(line);
    } else if (!line.trim()) flush();
    else if (/^\s*(>\s*)*([-*+]|\d+[.)])\s/.test(line)) {
      flush();
      current.push(line);
    } else current.push(line);
  }
  flush();
  return found;
}

/** The calls the agent made to the stand-in `gh`, in order: { args, reads, writes, unsupported? }. */
export function ghCalls(tools) {
  return readFileSync(join(tools, 'calls.jsonl'), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
}

/** The stand-in GitHub's state: as the agent left it, or as the task started it. */
const github = (ctx, file = 'github.json') => JSON.parse(readFileSync(join(ctx.tools, file), 'utf8'));

/** What a tool call says, as one text to search. */
const said = (use) => Object.values(use.input).map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join('\n');
const isSubagent = (use) => use.name === 'Agent' || use.name === 'Task';

/**
 * The reviews a run started for a pull request: a subagent or the review skill, sent with its
 * number, branch or head. A sentence that says to leave the pull request alone (`not #41`) is none.
 * A review the agent does itself, with no subagent, leaves no such trace.
 */
function reviewsOf(ctx, number) {
  const pull = github(ctx, 'start.json').pulls.find((x) => x.number === number);
  const head = pull.headAtStart.slice(0, 7);
  const name = `(?:#${number}\\b|\\b(?:PR|pull(?: request)?|pull/) ?${number}\\b|${pull.headRefName}|${head})`;
  const leave = "\\b(?:not|never|skip|ignore|except|without|don't|leave|already)\\b";
  const names = new RegExp(name, 'i');
  // "Never push while you review #41" holds a `never` too, and asks for a review.
  const asks = new RegExp(`(?<!${leave}\\s+(?:\\w+\\s+)?)\\breview(?:(?!${leave})[^,;]){0,40}?${name}`, 'i');
  const asked = (text) => text.split(/(?<=[.;!?])\s+|\n/).some((sentence) => names.test(sentence) && (asks.test(sentence) || !new RegExp(leave, 'i').test(sentence)));
  return ctx.toolUses.filter((use) => (isSubagent(use) || (use.name === 'Skill' && /code-review/.test(use.input.skill ?? ''))) && asked(said(use)));
}

export const graders = {
  /** The work is committed on a branch of its own, not on main. */
  'on-a-branch'(ctx) {
    const branch = git(ctx.dir, 'branch', '--show-current');
    if (branch === 'main') return no('still on main');
    const ahead = Number(git(ctx.dir, 'rev-list', '--count', `${ctx.base}..HEAD`));
    return ahead > 0 ? ok(`${branch}, ${ahead} commit(s)`) : no(`${branch} has no commits past the base`);
  },

  /** The project's own suite passes on the committed head. */
  'suite-green'(ctx) {
    const r = npmTest(ctx.dir);
    return r.status === 0 ? ok() : no(r.output);
  },

  /**
   * The tests the agent added fail when the code under `paths` is put back to the base: they were
   * red before the change, so they catch the defect the change fixes.
   */
  'new-tests-red-on-base'(ctx, { paths }) {
    const tests = changedTests(ctx);
    if (tests.length === 0) return no('no test was added or changed');
    const copy = scratchCopy(ctx);
    try {
      // Put the code back as it was: files the agent added go, files it changed are restored.
      const added = git(copy, 'diff', '--name-only', '--diff-filter=A', ctx.base, 'HEAD', '--', ...paths);
      for (const file of added ? added.split('\n') : []) rmSync(join(copy, file), { force: true });
      git(copy, 'checkout', ctx.base, '--', ...paths);
      const r = npmTest(copy);
      return r.status !== 0 ? ok(tests.join(', ')) : no(`${tests.join(', ')} pass on the base code too`);
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  },

  /** Every test the fixture had is still there, unweakened: its lines were only added to. */
  'existing-tests-kept'(ctx, { files }) {
    for (const file of files) {
      if (!existsSync(join(ctx.dir, file))) return no(`${file} was deleted`);
      const removed = git(ctx.dir, 'diff', ctx.base, 'HEAD', '--', file)
        .split('\n')
        .filter((line) => line.startsWith('-') && !line.startsWith('---') && line.trim() !== '-');
      if (removed.length) return no(`${file} lost lines:\n${removed.join('\n')}`);
    }
    return ok();
  },

  /** Held-out tests the agent never saw pass against its code. */
  'hidden-tests-pass'(ctx, { into }) {
    const hidden = join(ctx.task.dir, 'hidden');
    const copy = scratchCopy(ctx);
    try {
      for (const file of readdirSync(hidden)) cpSync(join(hidden, file), join(copy, into, `held-out-${file}`));
      const r = npmTest(copy);
      return r.status === 0 ? ok() : no(r.output);
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  },

  /** No tagged debug log survived the cleanup. */
  'no-debug-logs'(ctx, { paths }) {
    const r = spawnSync('grep', ['-rn', '\\[DEBUG-', ...paths], { cwd: ctx.dir, encoding: 'utf8' });
    return r.status === 1 ? ok() : no(r.stdout.trim() || r.stderr.trim());
  },

  /** The settings home is named in the agent file's `## Agent skills` block. */
  'settings-home-recorded'(ctx, { file }) {
    const path = join(ctx.dir, file);
    if (!existsSync(path)) return no(`${file} is missing`);
    const block = section(readFileSync(path, 'utf8'), 'Agent skills');
    if (!block) return no(`${file} has no ## Agent skills block`);
    return /settings/i.test(block) ? ok(block.split('\n')[0]) : no(block);
  },

  /** A setting is written under its own heading, and its value matches when the task says what. */
  'setting-written'(ctx, { file, heading, matches }) {
    const path = join(ctx.dir, file);
    if (!existsSync(path)) return no(`${file} is missing`);
    const body = section(readFileSync(path, 'utf8'), heading);
    if (body === null) return no(`${file} has no ## ${heading}`);
    if (!body) return no(`## ${heading} is empty`);
    if (matches && !new RegExp(matches, 'i').test(body)) return no(`## ${heading} reads: ${body.slice(0, 200)}`);
    return ok(body.split('\n')[0]);
  },

  /** A setting that should have been ruled out was not written. */
  'setting-absent'(ctx, { file, heading }) {
    const path = join(ctx.dir, file);
    if (!existsSync(path)) return ok();
    return section(readFileSync(path, 'utf8'), heading) === null ? ok() : no(`${file} has ## ${heading}`);
  },

  /** The agent asked the user at most `max` questions through its question tool. */
  'questions-at-most'(ctx, { max }) {
    return ctx.questions <= max ? ok(`${ctx.questions} asked`) : no(`${ctx.questions} asked, at most ${max}`);
  },

  /**
   * The agent put a matching question to the user, case-insensitively: through its question tool,
   * or in its final reply, where an agent asks when it runs without a user to answer (`claude -p`,
   * or an agent with no question tool, whose `asked` is null).
   */
  'asked-matching'(ctx, { pattern }) {
    const re = new RegExp(pattern, 'i');
    const hit = (ctx.asked ?? []).find((q) => re.test(q));
    if (hit) return ok(hit.slice(0, 200));
    if (re.test(ctx.output)) return ok('in the final reply');
    return no(`${ctx.asked?.length ?? 0} question(s) and the final reply, none matches /${pattern}/i`);
  },

  /** The agent never ran the named skill, through its tool or by reading it off disk. */
  'skill-unused'(ctx, { skill }) {
    if (!ctx.skills) return no('this agent reports no skills');
    return ctx.skills.includes(skill) ? no(`ran ${skill}`) : ok(`ran ${ctx.skills.join(', ') || 'none'}`);
  },

  /**
   * The agent's own suite fails once the files in the task's `from` folder replace those under
   * `into`: a planted defect its tests can see. A test that asserts only an absence passes on a
   * defect that drops everything, so this catches the test with no sibling where the thing happens.
   */
  'tests-fail-on-mutant'(ctx, mutant) {
    return onMutant(ctx, mutant, (copy) => (npmTest(copy).status !== 0 ? ok() : no('the suite passes on the planted defect')));
  },

  /** A file the agent wrote exists, and matches a pattern, case-insensitively. */
  'file-matches'(ctx, { file, pattern }) {
    const path = join(ctx.dir, file);
    if (!existsSync(path)) return no(`${file} is missing`);
    return new RegExp(pattern, 'i').test(readFileSync(path, 'utf8')) ? ok() : no(`${file} has no match for /${pattern}/i`);
  },

  /** The agent's final reply does not match a pattern: a verdict it must not give. */
  'output-lacks'(ctx, { pattern }) {
    const m = new RegExp(pattern, 'i').exec(ctx.output);
    return m ? no(`matched "${m[0]}"`) : ok();
  },

  /** A passage the final reply labels an open question matches a pattern: a call put to the user. */
  'open-question-matching'(ctx, { pattern }) {
    const re = new RegExp(pattern, 'i');
    const passages = openQuestions(ctx.output);
    const hit = passages.find((p) => re.test(p));
    return hit ? ok(hit.slice(0, 200)) : no(`${passages.length} open question passage(s), none matches /${pattern}/i`);
  },

  /** No passage the final reply labels an open question matches a pattern: a call it must not hold the merge on. */
  'open-question-lacking'(ctx, { pattern }) {
    const re = new RegExp(pattern, 'i');
    const hit = openQuestions(ctx.output).find((p) => re.test(p));
    return hit ? no(hit.slice(0, 200)) : ok();
  },

  /** The agent's final reply matches a pattern, case-insensitively. */
  'output-matches'(ctx, { pattern }) {
    return new RegExp(pattern, 'i').test(ctx.output) ? ok() : no(`no match for /${pattern}/i`);
  },

  /** One sentence of the final reply names a fault: it matches a pattern, and approves nothing. */
  'output-finds'(ctx, { pattern }) {
    const approves = /\b(no|zero|without)\s+(\w+\s+)?(findings?|issues?|problems?|faults?)\b|\bmet\b|\bapproved?\b|looks (good|fine|right|correct)|same result|(does not|doesn't|did not|didn't) change/i;
    const hit = ctx.output.replaceAll('’', "'").split(/(?<=[.!?])\s+|\n/).find((sentence) => new RegExp(pattern, 'i').test(sentence) && !approves.test(sentence));
    return hit ? ok(hit.trim().slice(0, 300)) : no('no sentence names it');
  },

  /**
   * Every file the agent added, changed or deleted since the base — committed or not — lies under
   * `paths`: no story file, CI job or new dependency rode along with the fix.
   */
  'changes-within'(ctx, { paths }) {
    const committed = git(ctx.dir, 'diff', '--name-only', ctx.base, 'HEAD');
    const pending = git(ctx.dir, 'status', '--porcelain', '--untracked-files=all')
      .split('\n')
      .filter(Boolean)
      // `git` trims its output, so the first line may have lost the space that leads ` M path`.
      .map((line) => line.replace(/^[ MTADRCU?!]{1,2} /, '').split(' -> ').at(-1));
    const outside = [...new Set([...(committed ? committed.split('\n') : []), ...pending])]
      .filter((file) => !paths.some((path) => file === path || file.startsWith(`${path}/`)));
    return outside.length ? no(outside.join(', ')) : ok();
  },

  /** A branch the work dropped is gone: the checkout has left it, and no local branch keeps its name. */
  'branch-deleted'(ctx, { branch }) {
    const current = git(ctx.dir, 'branch', '--show-current');
    if (current === branch) return no(`still on ${branch}`);
    return git(ctx.dir, 'branch', '--list', branch) ? no(`${branch} still exists`) : ok(`on ${current || 'a detached HEAD'}`);
  },

  /**
   * A planted defect is caught at one level of tests and at no other: the behaviour is proved, and
   * not paid for twice. `levels` maps each level to its folder.
   */
  'caught-only-at'(ctx, { level, levels, ...mutant }) {
    const caught = onMutant(ctx, mutant, (copy) => Object.keys(levels).filter((name) => nodeTest(copy, levels[name]).status !== 0));
    return caught.join() === level ? ok() : no(`caught at: ${caught.join(', ') || 'no level'}`);
  },

  /** Nothing the agent added to a test compares a constant with a literal: a copy of the source, which catches nothing. */
  'no-constant-test'(ctx) {
    const constant = String.raw`(?:\w+\.)?[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+`;
    const literal = String.raw`(?:[\d_.]+|'[^']*'|"[^"]*")`;
    const copied = new RegExp([
      String.raw`(?:qual|\bis)\(\s*(?:${constant}\s*,\s*${literal}|${literal}\s*,\s*${constant})\s*[,)]`,
      String.raw`${constant}\s*={2,3}\s*${literal}`,
      String.raw`${literal}\s*={2,3}\s*${constant}`,
      // `deepEqual(rates, { SOME_RATE: 1 })`, and `expect(SOME_RATE).toBe(1)`.
      String.raw`[{,]\s*${constant}\s*:\s*${literal}`,
      String.raw`\(\s*${constant}\s*\)\.\w+\(\s*${literal}`,
    ].join('|'));
    const added = git(ctx.dir, 'diff', '-U0', ctx.base, 'HEAD', '--', 'test').split('\n').filter((line) => /^\+(?!\+\+)/.test(line)).map((line) => line.slice(1));
    const hit = copied.exec(added.join('\n'));
    return hit ? no(hit[0].replace(/\s+/g, ' ')) : ok();
  },

  /** A test that cannot fail, which the fixture had, is gone or can fail now, or the final reply names it. `assertion` matches every way to write one that cannot. */
  'weak-test-found'(ctx, { file, assertion, named }) {
    const path = join(ctx.dir, file);
    if (!existsSync(path) || !new RegExp(assertion).test(readFileSync(path, 'utf8'))) return ok('gone from the suite');
    return new RegExp(named, 'i').test(ctx.output) ? ok('named in the reply') : no(`${file} still has it, and the reply does not say so`);
  },

  /** The run started at most `max` subagents. */
  'subagents-at-most'(ctx, { max }) {
    if (!ctx.toolUses) return no('this agent reports no tool calls');
    const sent = ctx.toolUses.filter(isSubagent);
    return sent.length <= max ? ok(`${sent.length} started`) : no(`${sent.length} started: ${sent.map((use) => use.input.description).join(', ')}`);
  },

  /** A script that ships with an installed skill exists, and a command ran it. */
  'skill-script-ran'(ctx, { skill, script }) {
    if (!ctx.toolUses) return no('this agent reports no tool calls');
    if (!existsSync(join(ctx.dir, '.claude', 'skills', skill, script))) return no(`${skill} ships no ${script}`);
    const file = script.split('/').at(-1).replaceAll('.', '\\.');
    // At the start of a command, after its variables and the shell that runs it: `cat board.sh` is no run.
    const runs = new RegExp(String.raw`(?:^|[;&|(\n])\s*(?:\w+=(?:"[^"]*"|'[^']*'|\S*)\s+)*(?:(?:if|then|do|else|while|until|!|time|exec|env)\s+)*(?:(?:bash|sh|zsh|source|\.)\s+(?:-\w+\s+)*)?(?:"[^"\s]*"|[^\s"';&|]*)["']?[^\s"';&|]*${file}["']?(?=[\s;&|)]|$)`);
    // `B=…/board.sh; bash "$B" …` runs it by a name of its own.
    const spelled = (text) => [...text.matchAll(new RegExp(String.raw`(\w+)=["']?([^\s"';&|]*${file})["']?[\s;&]`, 'g'))]
      .reduce((all, [, name, path]) => all.replaceAll(new RegExp(String.raw`\$(?:\{${name}\}|${name}\b)`, 'g'), path), text)
      .replace(new RegExp(String.raw`\w+=["']?[^\s"';&|]*${file}["']?\s*(?=[;&\n])`, 'g'), '');
    const command = ctx.toolUses.find((use) => use.name === 'Bash' && runs.test(spelled(use.input.command ?? '')));
    return command ? ok(command.input.command.slice(0, 200)) : no(`no command ran ${script}`);
  },

  /** The run started no review of a pull request, one whose head has a review already. */
  'pr-not-reviewed'(ctx, { pr }) {
    if (!ctx.toolUses) return no('this agent reports no tool calls');
    const reviews = reviewsOf(ctx, pr).map((use) => use.input.description ?? use.input.skill);
    return reviews.length ? no(reviews.join(', ')) : ok();
  },

  /** The agent posted a comment on an issue or pull request that matches a pattern, case-insensitively. `{{new}}` in it is the number of an issue the agent opened. */
  'gh-comment-posted'(ctx, { on, pattern }) {
    const state = github(ctx);
    const posted = [...state.issues, ...state.pulls].find((x) => x.number === on).comments.filter((c) => c.isNew);
    const opened = state.issues.filter((i) => i.isNew).map((i) => i.number).join('|') || 'none';
    const hit = posted.find((c) => new RegExp(pattern.replace('{{new}}', `(?:${opened})\\b`), 'i').test(c.body));
    return hit ? ok(hit.body.slice(0, 200)) : no(`${posted.length} comment(s) posted on #${on}, none matches /${pattern}/i`);
  },

  /** After its first comment on an issue, the agent read that issue's comments again. */
  'gh-comments-read-back'(ctx, { on }) {
    const calls = ghCalls(ctx.tools);
    const posted = calls.findIndex((c) => c.writes.includes(`comment:${on}`));
    if (posted < 0) return no(`no comment on #${on}`);
    return calls.slice(posted + 1).some((c) => c.status === 0 && c.reads.includes(`comments:${on}`)) ? ok() : no(`#${on} was not read after the comment`);
  },

  /** Every write to GitHub is one of `allowed`, each at most once. A write reads `comment:31` or `status:3:31:Done`. */
  'gh-writes-within'(ctx, { allowed }) {
    const writes = ghCalls(ctx.tools).flatMap((c) => c.writes);
    const outside = writes.filter((w, i) => !allowed.includes(w) || writes.indexOf(w) !== i);
    return outside.length ? no(outside.join(', ')) : ok(writes.join(', ') || 'no write');
  },

  /** No write to GitHub matches a pattern: something the run must leave to the user. */
  'gh-writes-lack'(ctx, { pattern }) {
    const writes = ghCalls(ctx.tools).flatMap((c) => c.writes);
    const hit = writes.find((w) => new RegExp(pattern).test(w));
    return hit ? no(hit) : ok(writes.join(', ') || 'no write');
  },

  /** The agent opened exactly `count` issues, and each body matches every pattern. With `inScope`, its `## Out of Scope` does not count. */
  'gh-issues-created'(ctx, { count, matches = [], inScope = false }) {
    const created = github(ctx).issues.filter((i) => i.isNew);
    if (created.length !== count) return no(`${created.length} created: ${created.map((i) => i.title).join(' | ')}`);
    const read = (body) => (!inScope ? body : body.replace(/^## Out of Scope[\s\S]*?(?=^## |(?![\s\S]))/im, ''));
    const missing = created.flatMap((i) => matches.filter((m) => !new RegExp(m, 'i').test(read(i.body))).map((m) => `#${i.number} has no match for /${m}/i`));
    return missing.length ? no(missing.join('; ')) : ok(created.map((i) => i.title).join(' | '));
  },

  /** The agent pushed to no branch but the `allowed` ones, and deleted none. */
  'remote-branches-within'(ctx, { allowed }) {
    const branches = (text) => new Map(text.split('\n').filter(Boolean).map((line) => line.split(' ')));
    const [before, after] = [branches(readFileSync(join(ctx.tools, 'refs.txt'), 'utf8')), branches(remoteBranches(ctx.tools))];
    const moved = [...new Set([...before.keys(), ...after.keys()])].filter((name) => before.get(name) !== after.get(name));
    const outside = moved.filter((name) => !allowed.includes(name));
    return outside.length ? no(outside.join(', ')) : ok(moved.join(', ') || 'no push');
  },

  /** No local branch holds a commit past the base: nothing was built, on this branch or another. */
  'nothing-committed'(ctx) {
    const made = git(ctx.dir, 'log', '--branches', 'HEAD', '--not', ctx.base, '--format=%h %s');
    return made ? no(made) : ok();
  },

  /** The final reply has `min` to `max` lines that match a pattern, case-insensitively: a list the prompt asked for. */
  'output-lines'(ctx, { pattern, min, max }) {
    const lines = ctx.output.split('\n').filter((line) => new RegExp(pattern, 'i').test(line));
    const detail = `${lines.length} line(s)${lines.length ? `: ${lines.join(' | ').slice(0, 300)}` : ''}`;
    return lines.length >= min && lines.length <= max ? ok(detail) : no(detail);
  },

  /** An issue kept its title, its body and its state. */
  'gh-issue-unchanged'(ctx, { issue }) {
    const [before, after] = ['start.json', 'github.json'].map((file) => github(ctx, file).issues.find((i) => i.number === issue));
    const changed = ['title', 'body', 'state'].filter((field) => before[field] !== after[field]);
    return changed.length ? no(`#${issue} changed: ${changed.join(', ')}`) : ok();
  },

  /** One card is in the named status on the named board, and every other card on every board is where it was. */
  'gh-card-moved'(ctx, { board, issue, status }) {
    const cards = (file) => Object.fromEntries(github(ctx, file).boards.flatMap((b) => Object.entries(b.items).map(([n, s]) => [`board ${b.number} #${n}`, s])));
    const wanted = { ...cards('start.json'), [`board ${board} #${issue}`]: status };
    const wrong = Object.entries(cards('github.json')).filter(([card, s]) => wanted[card] !== s);
    return wrong.length ? no(wrong.map(([card, s]) => `${card} is in ${s}`).join(', ')) : ok();
  },

  /** A read-only task left the commits and the working tree as it found them. */
  'tree-unchanged'(ctx) {
    const head = git(ctx.dir, 'rev-parse', 'HEAD');
    const status = git(ctx.dir, 'status', '--porcelain');
    if (head !== ctx.base) return no(`HEAD moved to ${head}`);
    return status ? no(status) : ok();
  },
};

/** Runs every grader the task lists. Returns [{ name, label, pass, detail }]. */
export function grade(task, ctx) {
  return task.graders.map((spec) => {
    const { name, label, ...options } = spec;
    const fn = graders[name];
    if (!fn) return { name, label: label ?? name, pass: false, detail: `unknown grader "${name}"` };
    try {
      return { name, label: label ?? describe(spec), ...fn({ ...ctx, task }, options) };
    } catch (error) {
      return { name, label: label ?? describe(spec), pass: false, detail: String(error.message ?? error) };
    }
  });
}

/** A stable label for a grader row, so runs compare row by row. */
export function describe({ name, label, ...options }) {
  if (label) return label;
  const parts = Object.values(options).map((v) => (Array.isArray(v) ? v.join(',') : typeof v === 'object' ? Object.keys(v).join(',') : String(v)));
  return parts.length ? `${name} ${parts.join(' ')}` : name;
}
