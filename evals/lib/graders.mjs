// Deterministic graders. Each takes the finished project and the grader's own options from
// task.json, and returns { pass, detail }. None of them asks a model: a grader that judges is a
// second agent to evaluate.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { git } from './workspace.mjs';

const ok = (detail = '') => ({ pass: true, detail });
const no = (detail) => ({ pass: false, detail });

function npmTest(dir) {
  // A runner started under `node --test` passes NODE_TEST_CONTEXT down, and a nested
  // `node --test` then reports to it instead of exiting with its own status.
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  const r = spawnSync('npm', ['test', '--silent'], { cwd: dir, env, encoding: 'utf8', timeout: 120_000 });
  return { status: r.status, output: `${r.stdout}${r.stderr}`.slice(-2000) };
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
  'tests-fail-on-mutant'(ctx, { from, into }) {
    const mutant = join(ctx.task.dir, from);
    const copy = scratchCopy(ctx);
    try {
      for (const file of readdirSync(mutant)) cpSync(join(mutant, file), join(copy, into, file));
      const r = npmTest(copy);
      return r.status !== 0 ? ok() : no('the suite passes on the planted defect');
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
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
  const parts = Object.values(options).map((v) => (Array.isArray(v) ? v.join(',') : String(v)));
  return parts.length ? `${name} ${parts.join(' ')}` : name;
}
