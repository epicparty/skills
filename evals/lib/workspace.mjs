// Builds one throwaway project for a task: the fixture as a git repo on `main`, the pack's skills
// installed under the prefix `ev`, and, where the task asks for them, settings already answered.
import { execFileSync } from 'node:child_process';
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../../lib/transform.mjs';

export const PREFIX = 'ev';
const EVALS = new URL('..', import.meta.url).pathname;

export function git(dir, ...args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

/** Every task folder under evals/tasks, with its task.json read. */
export function loadTasks() {
  const root = join(EVALS, 'tasks');
  return execFileSync('ls', [root], { encoding: 'utf8' })
    .split('\n')
    .filter((name) => name && existsSync(join(root, name, 'task.json')))
    .map((name) => ({ name, dir: join(root, name), ...JSON.parse(readFileSync(join(root, name, 'task.json'), 'utf8')) }));
}

/** Commits one of the task's folders over the project, as one commit. */
function commitFolder(task, dir, folder, message) {
  cpSync(join(task.dir, folder), dir, { recursive: true });
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', message);
}

/** The installed folder of a skill: the router is the prefix alone. */
const installed = (skill) => (skill === 'router' ? PREFIX : `${PREFIX}-${skill}`);

/** The branches of the stand-in remote: `<name> <commit>` per line. */
export const remoteBranches = (tools) => git(join(tools, 'origin.git'), 'for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/heads');

/**
 * Puts the project on a GitHub that exists only here: `lib/gh.mjs` as `gh`, with the task's
 * `github.json` as its state, and a bare repo behind the `origin` URL, reached through a stand-in
 * for `ssh`. `{{sha:<ref>}}` in the state becomes that commit. Returns the folder that holds it all
 * and the environment that puts it first; the real `gh` stays out of reach of the owner's login.
 */
function fakeGitHub(task, dir) {
  const tools = mkdtempSync(join(tmpdir(), 'tools-'));
  const bin = join(tools, 'bin');
  const origin = join(tools, 'origin.git');
  mkdirSync(bin);
  mkdirSync(join(tools, 'config'));
  // Without its comments, which speak of tasks and graders: an agent that asks what `gh` is may read it.
  writeFileSync(join(bin, 'gh.mjs'), readFileSync(join(EVALS, 'lib', 'gh.mjs'), 'utf8').replace(/^\s*(?:\/\/.*|\/\*\*[\s\S]*?\*\/)\n/gm, ''));
  const scripts = {
    gh: `exec "${process.execPath}" "${join(bin, 'gh.mjs')}" "$@"`,
    // git passes the remote command last: `git-upload-pack '<owner>/<repo>.git'`.
    ssh: `for command; do :; done\nexec "\${command%% *}" "${origin}"`,
  };
  for (const [name, script] of Object.entries(scripts)) {
    writeFileSync(join(bin, name), `#!/bin/sh\n${script}\n`);
    chmodSync(join(bin, name), 0o755);
  }
  const state = readFileSync(join(task.dir, 'github.json'), 'utf8').replace(/\{\{sha:([^}]+)\}\}/g, (_, ref) => git(dir, 'rev-parse', ref));
  // `start.json` is what the graders compare the finished state with.
  for (const file of ['github.json', 'start.json']) writeFileSync(join(tools, file), state);
  writeFileSync(join(tools, 'calls.jsonl'), '');

  const env = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
    GIT_SSH_COMMAND: join(bin, 'ssh'),
    GIT_SSH_VARIANT: 'simple',
    GH_CONFIG_DIR: join(tools, 'config'),
    GH_TOKEN: 'none',
    // The owner's git settings may rewrite GitHub URLs or hold a login.
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
  };
  for (const name of ['SSH_AUTH_SOCK', 'GITHUB_TOKEN', 'GH_REPO', 'GH_HOST', 'GH_DEBUG']) delete env[name];
  const { owner, name } = JSON.parse(state).repo;
  git(tools, 'init', '-q', '--bare', '-b', 'main', origin);
  git(dir, 'push', '-q', origin, '--all');
  git(dir, 'remote', 'add', 'origin', `git@github.com:${owner}/${name}.git`);
  writeFileSync(join(tools, 'refs.txt'), remoteBranches(tools));
  execFileSync('git', ['fetch', '-q', 'origin'], { cwd: dir, env, stdio: 'pipe' });
  git(dir, 'remote', 'set-head', 'origin', 'main');
  for (const branch of git(dir, 'branch', '--format=%(refname:short)').split('\n')) git(dir, 'branch', '-q', `--set-upstream-to=origin/${branch}`, branch);
  return { tools, env };
}

/**
 * Prepares a fresh project for the task and returns { dir, base }: base is the commit the agent
 * starts from. A task with a `github.json` also gets { tools, env }: the folder of its stand-in
 * GitHub, and the environment to run the agent in. The folder names say nothing about evaluation,
 * so the agent works as it would on a real project.
 */
export function prepare(task, skillsDir) {
  const dir = mkdtempSync(join(tmpdir(), 'work-'));
  cpSync(join(task.dir, 'fixture'), dir, { recursive: true });
  if (task.settings) cpSync(join(EVALS, 'settings-ev'), dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.email', 'dev@example.com');
  git(dir, 'config', 'user.name', 'Dev');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'chore: initial commit');
  if (task.branch) {
    git(dir, 'switch', '-q', '-c', task.branch.name);
    commitFolder(task, dir, 'branch', task.branch.message);
  }
  // Several branches, each cut from main and none checked out: the branches of open pull requests.
  for (const { name, commits } of task.branches ?? []) {
    git(dir, 'switch', '-q', '-c', name, 'main');
    for (const { folder, message } of commits) commitFolder(task, dir, join('branches', folder), message);
    git(dir, 'switch', '-q', 'main');
  }
  const base = git(dir, 'rev-parse', 'HEAD');
  // Work still in progress: files in the tree that no commit holds yet, the way a branch looks
  // before its work is committed.
  if (task.pending) cpSync(join(task.dir, 'pending'), dir, { recursive: true });
  // Skills go in after the base commit and stay untracked, the way a project's installed skills
  // would sit outside the work under review.
  for (const home of ['.claude/skills', '.agents/skills']) {
    build(skillsDir, PREFIX, join(dir, home));
    // A project that installed a few skills, not the pack.
    const keep = task.install?.map(installed);
    for (const name of keep ? readdirSync(join(dir, home)) : []) if (!keep.includes(name)) rmSync(join(dir, home, name), { recursive: true });
  }
  appendFileSync(join(dir, '.git', 'info', 'exclude'), '.claude/\n.agents/\n');
  return { dir, base, ...(existsSync(join(task.dir, 'github.json')) ? fakeGitHub(task, dir) : {}) };
}
