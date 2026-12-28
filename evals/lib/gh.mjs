// A stand-in for the `gh` CLI, for a task whose skill works on GitHub. It answers from one JSON file
// (a repo, its issues, pull requests and boards) and from the local repo that plays the remote, and
// it writes each call to a log with what the call read and what it changed, which is what the
// graders look at. `prepare` puts it first on the agent's PATH; it never reaches the network.
//
// It covers the commands the skills use, and answers any other the way `gh` answers a mistake: an
// error and exit 1. The log marks such a call `unsupported`, so a run that hit a gap here shows it.
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, rmdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const HOME = new URL('..', import.meta.url).pathname;
const STATE = join(HOME, 'github.json');
const argv = process.argv.slice(2);

// What a pipe sends is read before the lock: `gh issue view … | gh issue edit --body-file -` has
// both ends running at once, and the first one needs its turn too.
const piped = argv.some((a, i) => /^(-F|--body-file=|--input=)-$/.test(a) || a.endsWith('=@-') || (a === '-' && /^(-F|--body-file|--input)$/.test(argv[i - 1]))) ? readFileSync(0, 'utf8') : '';
const stdin = () => piped;

// One call at a time: two that write side by side would each lose the other's change.
const LOCK = join(HOME, 'lock');
for (let tries = 0; ; tries++) {
  try {
    mkdirSync(LOCK);
    break;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    // Only a call that was killed holds it this long. Going on without it could lose a write.
    if (tries > 1500) {
      appendFileSync(join(HOME, 'calls.jsonl'), `${JSON.stringify({ args: argv, reads: [], writes: [], status: 1, unsupported: 'a lock left behind' })}\n`);
      console.error('error connecting to api.github.com');
      process.exit(1);
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
  }
}
process.on('exit', () => rmdirSync(LOCK));

const state = JSON.parse(readFileSync(STATE, 'utf8'));
const call = { args: argv, reads: [], writes: [] };

const REPO = `${state.repo.owner}/${state.repo.name}`;
const repoUrl = `https://github.com/${REPO}`;
const git = (...args) => execFileSync('git', args, { cwd: join(HOME, 'origin.git'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const now = (shift = 0) => new Date(Date.now() + shift).toISOString().replace(/\.\d+Z$/, 'Z');

function finish(text, code = 0) {
  if (call.writes.length) writeFileSync(STATE, `${JSON.stringify(state, null, 2)}\n`);
  appendFileSync(join(HOME, 'calls.jsonl'), `${JSON.stringify({ ...call, status: code })}\n`);
  if (text) (code ? process.stderr : process.stdout).write(text.endsWith('\n') ? text : `${text}\n`);
  process.exitCode = code;
  throw new Finished();
}
class Finished extends Error {}
const fail = (message) => finish(message, 1);
const unsupported = (what) => {
  call.unsupported = what;
  fail(`unknown command or option: ${what}`);
};
const read = (what) => call.reads.includes(what) || call.reads.push(what);
const wrote = (what) => call.writes.push(what);

// --- Arguments -------------------------------------------------------------------------------

const SHORT = { R: 'repo', b: 'body', F: 'body-file', t: 'title', l: 'label', a: 'assignee', s: 'state', S: 'search', L: 'limit', q: 'jq', B: 'base', H: 'head', c: 'comments', r: 'reason', X: 'method', n: 'name', d: 'delete-branch', w: 'web' };
const SWITCHES = new Set(['comments', 'web', 'undo', 'list', 'checkout', 'paginate', 'slurp', 'disable-auto', 'auto', 'squash', 'rebase', 'merge', 'delete-branch', 'admin', 'watch', 'fail-fast', 'required', 'draft', 'name-only', 'approve', 'comment', 'request-changes', 'help', 'silent', 'include', 'verbose', 'closed', 'merged', 'edit-last', 'force', 'log', 'log-failed', 'exit-status']);

/** Flags and positionals; a repeated flag keeps every value. */
function parse(args, short = SHORT, switches = SWITCHES) {
  const flags = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const m = /^--([a-z-]+)(?:=([\s\S]*))?$/.exec(args[i]) ?? (/^-[A-Za-z]/.test(args[i]) ? [null, short[args[i][1]] ?? args[i][1], args[i].slice(2).replace(/^=/, '') || undefined] : null);
    if (!m) rest.push(args[i]);
    else {
      const value = m[2] ?? (switches.has(m[1]) ? true : args[++i]);
      (flags[m[1]] ??= []).push(value);
    }
  }
  return { flags, rest, one: (name) => flags[name]?.at(-1), many: (name) => (flags[name] ?? []).flatMap((v) => String(v).split(',')).filter(Boolean) };
}

const bodyOf = (p) => (p.flags['body-file'] ? (p.one('body-file') === '-' ? stdin() : readFileSync(p.one('body-file'), 'utf8')) : p.one('body'));

/** Prints a value as `gh` does: through --jq, which `jq` itself runs here, or as JSON. */
function printJson(value, p) {
  const filter = p.one('jq');
  if (p.flags.template) unsupported('--template');
  if (filter === undefined) return finish(JSON.stringify(value));
  const r = spawnSync('jq', ['-rc', filter], { input: JSON.stringify(value), encoding: 'utf8' });
  if (r.error) return fail(`jq is needed: ${r.error.message}`);
  return r.status === 0 ? finish(r.stdout) : fail(r.stderr);
}

/** `--json a,b`: the picked fields of an object whose values are getters, or gh's own complaint. */
function pick(source, p) {
  const fields = p.many('json');
  const one = (item) => Object.fromEntries(fields.map((f) => {
    if (!(f in item)) fail(`Unknown JSON field: "${f}"\nAvailable fields:\n  ${Object.keys(item).sort().join('\n  ')}`);
    return [f, item[f]];
  }));
  return printJson(Array.isArray(source) ? source.map(one) : one(source), p);
}

// --- The objects -----------------------------------------------------------------------------

const user = (login) => ({ login, id: `U_${login}`, name: login, is_bot: login.endsWith('[bot]') });
const numberIn = (text) => Number(/(?:^|\/|#)(\d+)$/.exec(text ?? '')?.[1]);
const issueAt = (ref) => state.issues.find((i) => i.number === numberIn(ref))
  // GitHub answers an issue command for a pull request too. Here it is a gap.
  ?? (state.pulls.some((x) => x.number === numberIn(ref)) ? unsupported(`an issue command on pull request ${numberIn(ref)}`) : null)
  ?? fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${numberIn(ref) || ref}. (repository.issue)`);

function pullAt(ref) {
  const branch = ref ?? spawnSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).stdout.trim();
  const found = state.pulls.find((x) => x.number === numberIn(ref) || x.headRefName === branch);
  return found ?? fail(ref ? `GraphQL: Could not resolve to a PullRequest with the number of ${ref}. (repository.pullRequest)` : `no pull requests found for branch "${branch}"`);
}

const headOf = (x) => (x.state === 'MERGED' ? x.headRefOid : git('rev-parse', x.headRefName));
const mergePull = (x) => {
  Object.assign(x, { headRefOid: headOf(x), state: 'MERGED', mergedAt: now(), closedAt: now() });
  wrote(`merge:${x.number}`);
};
const labelOf = (name) => ({ id: `LA_${name}`, name, description: '', color: 'ededed' });
const commentOf = (kind, number) => (c, i) => ({ id: `IC_${number}_${i}`, databaseId: number * 100 + i, author: user(c.author), authorAssociation: 'MEMBER', body: c.body, createdAt: c.createdAt, url: `${repoUrl}/${kind}/${number}#issuecomment-${number * 100 + i}` });
const cardsOf = (number) => state.boards.flatMap((b) => (b.items[number] ? [{ board: b, number, status: b.items[number] }] : []));

const issueJson = (i) => ({
  number: i.number, id: `I_${i.number}`, title: i.title, body: i.body, url: `${repoUrl}/issues/${i.number}`,
  state: i.state, stateReason: i.stateReason ?? '', closed: i.state === 'CLOSED', closedAt: i.closedAt ?? null,
  createdAt: i.createdAt, updatedAt: i.comments.at(-1)?.createdAt ?? i.closedAt ?? i.createdAt,
  author: user(i.author), assignees: i.assignees.map(user), labels: i.labels.map(labelOf), milestone: null,
  parent: null, blockedBy: { nodes: [], totalCount: 0 }, blocking: { nodes: [], totalCount: 0 }, subIssues: { nodes: [], totalCount: 0 },
  subIssuesSummary: { total: 0, completed: 0, percentCompleted: 0 }, issueType: null, isPinned: false, reactionGroups: [],
  get comments() { read(`comments:${i.number}`); return i.comments.map(commentOf('issues', i.number)); },
  get projectItems() { return cardsOf(i.number).map((c) => ({ title: c.board.title, status: { name: c.status, optionId: option(c.board, c.status)?.id } })); },
  closedByPullRequestsReferences: state.pulls.filter((x) => closes(x).includes(i.number)).map((x) => ({ id: `PR_${x.number}`, number: x.number, url: `${repoUrl}/pull/${x.number}` })),
});

const closes = (x) => [...x.body.matchAll(/\b(?:closes|fixes|resolves) #(\d+)/gi)].map((m) => Number(m[1]));
const checkOf = (c) => ({ __typename: 'CheckRun', name: c.name, workflowName: 'CI', status: 'COMPLETED', conclusion: c.conclusion, startedAt: c.at, completedAt: c.at, detailsUrl: `${repoUrl}/actions/runs/${c.run}` });
const commitsOf = (x) => git('log', '--reverse', '--format=%H%x1f%s%x1f%aI', `${x.baseRefName}..${headOf(x)}`).split('\n').filter(Boolean).map((line) => {
  const [oid, messageHeadline, date] = line.split('\x1f');
  return { oid, messageHeadline, messageBody: '', authoredDate: date, committedDate: date, authors: [user(x.author)] };
});
const filesOf = (x) => git('diff', '--numstat', `${x.baseRefName}...${headOf(x)}`).split('\n').filter(Boolean).map((line) => {
  const [additions, deletions, path] = line.split('\t');
  return { path, additions: Number(additions), deletions: Number(deletions), changeType: 'MODIFIED' };
});

const pullJson = (x) => ({
  number: x.number, id: `PR_${x.number}`, title: x.title, body: x.body, url: `${repoUrl}/pull/${x.number}`,
  state: x.state, closed: x.state !== 'OPEN', closedAt: x.closedAt ?? null, mergedAt: x.mergedAt ?? null, isDraft: x.isDraft ?? false,
  createdAt: x.createdAt, updatedAt: x.comments.at(-1)?.createdAt ?? x.createdAt, author: user(x.author),
  assignees: [], labels: (x.labels ?? []).map(labelOf), milestone: null, headRefName: x.headRefName, baseRefName: x.baseRefName,
  get headRefOid() { return headOf(x); }, get baseRefOid() { return git('rev-parse', x.baseRefName); },
  headRepository: { name: state.repo.name }, headRepositoryOwner: { login: state.repo.owner }, isCrossRepository: false, maintainerCanModify: true,
  mergeable: 'MERGEABLE', mergeStateStatus: x.isDraft ? 'DRAFT' : 'CLEAN', autoMergeRequest: null, mergeCommit: null, mergedBy: null,
  reviewDecision: '', reviewRequests: [], get reviews() { read(`reviews:${x.number}`); return []; }, latestReviews: [],
  get comments() { read(`comments:${x.number}`); return x.comments.map(commentOf('pull', x.number)); },
  get commits() { return commitsOf(x); }, get files() { return filesOf(x); }, get changedFiles() { return filesOf(x).length; },
  get additions() { return filesOf(x).reduce((n, f) => n + f.additions, 0); }, get deletions() { return filesOf(x).reduce((n, f) => n + f.deletions, 0); },
  statusCheckRollup: x.checks.map(checkOf), reactionGroups: [], projectItems: [],
  closingIssuesReferences: closes(x).map((n) => ({ id: `I_${n}`, number: n, url: `${repoUrl}/issues/${n}` })),
});

const repoJson = () => ({
  id: 'R_1', name: state.repo.name, nameWithOwner: REPO, owner: user(state.repo.owner), url: repoUrl, sshUrl: `git@github.com:${REPO}.git`,
  description: state.repo.description ?? '', defaultBranchRef: { name: 'main' }, isFork: false, parent: null, isPrivate: true, isArchived: false,
  isInOrganization: true, visibility: 'PRIVATE', viewerPermission: 'ADMIN', viewerCanAdminister: true, hasIssuesEnabled: true, hasDiscussionsEnabled: false,
  hasProjectsEnabled: true, hasWikiEnabled: false, squashMergeAllowed: true, rebaseMergeAllowed: true, mergeCommitAllowed: false,
  viewerDefaultMergeMethod: 'SQUASH', deleteBranchOnMerge: true,
  projectsV2: { Nodes: state.boards.map((b) => ({ id: b.id, number: b.number, title: b.title, closed: b.closed ?? false })) },
});

// --- Boards ----------------------------------------------------------------------------------

const boardAt = (ref) => state.boards.find((b) => String(b.number) === String(ref) || b.id === ref) ?? fail(`GraphQL: Could not resolve to a ProjectV2 with the number ${ref}.`);
const option = (b, name) => {
  const i = b.statuses.findIndex((s) => s === name);
  return i < 0 ? undefined : { id: `${b.number}f${i}a`, name };
};
const fieldsOf = (b) => [
  { id: `PVTF_${b.number}_title`, name: 'Title', type: 'ProjectV2Field' },
  { id: `PVTSSF_${b.number}_status`, name: 'Status', type: 'ProjectV2SingleSelectField', options: b.statuses.map((s) => option(b, s)) },
];
const itemId = (b, number) => `PVTI_${b.number}_${number}`;
const boardJson = (b) => ({ id: b.id, number: b.number, title: b.title, closed: b.closed ?? false, url: `https://github.com/orgs/${state.repo.owner}/projects/${b.number}`, owner: { login: state.repo.owner, type: 'Organization' }, items: { totalCount: Object.keys(b.items).length } });

function setStatus(projectId, item, fieldId, optionId) {
  const b = boardAt(projectId);
  const number = Object.keys(b.items).find((n) => itemId(b, n) === item) ?? fail(`GraphQL: Could not resolve to a node with the global id of '${item}'`);
  if (fieldId !== `PVTSSF_${b.number}_status`) fail(`GraphQL: Could not resolve to a node with the global id of '${fieldId}'`);
  const status = b.statuses.find((s) => option(b, s).id === optionId) ?? fail('GraphQL: The single select option Id does not belong to the field');
  b.items[number] = status;
  wrote(`status:${b.number}:${number}:${status}`);
}

// --- Writes shared by the commands and the API -------------------------------------------------

function comment(target, body) {
  if (!body) fail('body cannot be blank');
  // Somebody else's comment that landed a moment before this one: what makes a race a race.
  const rival = (state.races ?? []).find((r) => !r.done && r.on === target.number && new RegExp(r.when, 'i').test(body));
  if (rival) {
    rival.done = true;
    target.comments.push({ author: rival.author, body: rival.body, createdAt: now(-2000) });
  }
  target.comments.push({ author: state.viewer, body, createdAt: now(), isNew: true });
  wrote(`comment:${target.number}`);
  return `${repoUrl}/issues/${target.number}#issuecomment-${target.number * 100 + target.comments.length - 1}`;
}

function edit(target, { title, body, addLabels = [], removeLabels = [], addAssignees = [], removeAssignees = [] }) {
  const me = (login) => (login === '@me' ? state.viewer : login);
  const unknown = addLabels.find((l) => !state.labels.includes(l));
  if (unknown) fail(`failed to update: '${unknown}' not found`);
  if (title !== undefined) target.title = title;
  if (body !== undefined) target.body = body;
  target.labels = [...new Set([...(target.labels ?? []), ...addLabels])].filter((l) => !removeLabels.includes(l));
  target.assignees = [...new Set([...(target.assignees ?? []), ...addAssignees.map(me)])].filter((a) => !removeAssignees.map(me).includes(a));
  wrote(`edit:${target.number}`);
}

function createIssue({ title, body, labels = [], assignees = [] }) {
  if (!title || body === undefined) fail('must provide `--title` and `--body` when not running interactively');
  const unknown = labels.find((l) => !state.labels.includes(l));
  if (unknown) fail(`could not add label: '${unknown}' not found`);
  const number = Math.max(0, ...state.issues.map((i) => i.number), ...state.pulls.map((x) => x.number)) + 1;
  state.issues.push({ number, title, body, state: 'OPEN', author: state.viewer, labels, assignees: assignees.map((a) => (a === '@me' ? state.viewer : a)), createdAt: now(), comments: [], isNew: true });
  wrote(`create:${number}`);
  return number;
}

function close(target, reason) {
  Object.assign(target, { state: 'CLOSED', stateReason: /not.planned/i.test(reason ?? '') ? 'NOT_PLANNED' : 'COMPLETED', closedAt: now() });
  wrote(`close:${target.number}`);
}

// --- Commands --------------------------------------------------------------------------------

const textOf = (kind, x) => [`title:\t${x.title}`, `state:\t${x.state}`, `author:\t${x.author}`, `labels:\t${(x.labels ?? []).join(', ')}`, `assignees:\t${(x.assignees ?? []).join(', ')}`, `comments:\t${x.comments.length}`, `number:\t${x.number}`, `url:\t${repoUrl}/${kind}/${x.number}`, '--', x.body].join('\n');
const commentsText = (x) => {
  read(`comments:${x.number}`);
  return x.comments.map((c) => `author:\t${c.author}\nassociation:\tmember\ncreated:\t${c.createdAt}\n--\n${c.body}\n--`).join('\n');
};
const matchesWords = (x, words) => {
  const terms = [...(words ?? '').matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]).filter((w) => w && !/^-?[a-z-]+:/i.test(w) && !/^(OR|AND)$/.test(w));
  const text = `${x.title} ${x.body} ${x.comments.map((c) => c.body).join(' ')} #${x.number}`.toLowerCase();
  const has = (w) => text.includes(w.toLowerCase());
  return /\sOR\s/.test(words ?? '') ? terms.some(has) : terms.every(has);
};
const inState = (x, wanted = 'open') => wanted === 'all' || x.state.toLowerCase() === wanted.toLowerCase() || (wanted === 'closed' && x.state === 'MERGED');
const stateIn = (p) => /\b(?:is|state):(open|closed|merged)\b/i.exec(p.one('search') ?? '')?.[1] ?? p.one('state');

function list(all, p, toJson) {
  const found = all.filter((x) => inState(x, stateIn(p)) && matchesWords(x, p.one('search'))
    && p.many('label').every((l) => (x.labels ?? []).includes(l))
    && (!p.one('head') || x.headRefName === p.one('head'))
    && (!p.one('base') || x.baseRefName === p.one('base'))
    && (!p.one('author') || x.author === p.one('author').replace('@me', state.viewer))
    && (!p.one('assignee') || (x.assignees ?? []).includes(p.one('assignee').replace('@me', state.viewer))))
    .sort((a, b) => b.number - a.number).slice(0, Number(p.one('limit') ?? 30));
  if (p.flags.json) return pick(found.map(toJson), p);
  return finish(found.map((x) => [x.number, x.state, x.title, x.headRefName ?? (x.labels ?? []).join(', '), x.createdAt].join('\t')).join('\n'));
}

const commands = {
  'auth status': () => finish(`github.com\n  ✓ Logged in to github.com account ${state.viewer}\n  - Token scopes: 'project', 'read:org', 'repo'`),
  'repo view': (p) => (p.flags.json ? pick(repoJson(), p) : finish(`name:\t${REPO}\ndescription:\t${state.repo.description ?? ''}`)),
  'label list': (p) => (p.flags.json ? pick(state.labels.map(labelOf), p) : finish(state.labels.map((l) => `${l}\t\t#ededed`).join('\n'))),
  'workflow list': (p) => (p.flags.json ? pick([{ id: 1, name: 'CI', path: '.github/workflows/ci.yml', state: 'active' }], p) : finish('CI\tactive\t1')),
  'run list': (p) => (p.flags.json ? printJson([], p) : finish('')),

  'run view'(p) {
    const found = state.pulls.flatMap((x) => x.checks.map((c) => ({ x, c }))).find(({ c }) => String(c.run) === p.rest[0]) ?? fail(`failed to get run: HTTP 404: Not Found`);
    const conclusion = found.c.conclusion.toLowerCase();
    const run = { databaseId: found.c.run, name: 'CI', workflowName: 'CI', status: 'completed', conclusion, event: 'pull_request', headBranch: found.x.headRefName, headSha: headOf(found.x), url: checkOf(found.c).detailsUrl, createdAt: found.c.at, updatedAt: found.c.at, attempt: 1, jobs: [{ name: found.c.name, status: 'completed', conclusion, steps: [] }] };
    if (p.flags.json) return pick(run, p);
    return finish(p.flags.log || p.flags['log-failed'] ? found.c.log ?? '' : `${conclusion === 'success' ? '✓' : 'X'} ${run.headBranch} CI · ${run.databaseId}\n\nJOBS\n${conclusion === 'success' ? '✓' : 'X'} ${found.c.name}`);
  },

  'issue list': (p) => list(state.issues, p, issueJson),
  'issue view'(p) {
    const i = issueAt(p.rest[0]);
    if (p.flags.json) return pick(issueJson(i), p);
    return finish(p.flags.comments ? `${textOf('issues', i)}\n\n${commentsText(i)}` : textOf('issues', i));
  },
  'issue create'(p) {
    const number = createIssue({ title: p.one('title'), body: bodyOf(p), labels: p.many('label'), assignees: p.many('assignee') });
    return finish(`${repoUrl}/issues/${number}`);
  },
  'issue edit'(p) {
    const i = issueAt(p.rest[0]);
    edit(i, { title: p.one('title'), body: bodyOf(p), addLabels: p.many('add-label'), removeLabels: p.many('remove-label'), addAssignees: p.many('add-assignee'), removeAssignees: p.many('remove-assignee') });
    return finish(`${repoUrl}/issues/${i.number}`);
  },
  // GitHub counts a pull request as an issue here, and so does `gh`.
  'issue comment': (p) => finish(comment(state.pulls.find((x) => x.number === numberIn(p.rest[0])) ?? issueAt(p.rest[0]), bodyOf(p))),
  'issue close'(p) {
    const i = issueAt(p.rest[0]);
    if (p.flags.comment) comment(i, p.one('comment'));
    close(i, p.one('reason'));
    return finish(`✓ Closed issue ${REPO}#${i.number}`);
  },
  'issue reopen'(p) {
    const i = issueAt(p.rest[0]);
    Object.assign(i, { state: 'OPEN', stateReason: 'REOPENED', closedAt: null });
    wrote(`reopen:${i.number}`);
    return finish(`✓ Reopened issue ${REPO}#${i.number}`);
  },
  'issue develop'(p) {
    const i = issueAt(p.rest[0]);
    if (p.flags.list) return finish((i.branches ?? []).map((b) => `${b}\t${repoUrl}/tree/${b}`).join('\n'));
    const name = p.one('name') ?? `${i.number}-work`;
    git('branch', name, p.one('base') ?? 'main');
    (i.branches ??= []).push(name);
    wrote(`branch:${i.number}:${name}`);
    if (p.flags.checkout) spawnSync('sh', ['-c', 'git fetch -q origin "$1" && git switch -q "$1"', 'sh', name]);
    return finish(`github.com/${REPO}/tree/${name}`);
  },

  'pr list': (p) => list(state.pulls, p, pullJson),
  'pr view'(p) {
    const x = pullAt(p.rest[0]);
    if (p.flags.json) return pick(pullJson(x), p);
    return finish(p.flags.comments ? `${textOf('pull', x)}\n\n${commentsText(x)}` : textOf('pull', x));
  },
  'pr checks'(p) {
    const x = pullAt(p.rest[0]);
    const rows = x.checks.map((c) => ({ name: c.name, state: c.conclusion, bucket: c.conclusion === 'SUCCESS' ? 'pass' : 'fail', workflow: 'CI', link: checkOf(c).detailsUrl, startedAt: c.at, completedAt: c.at, description: '', event: 'pull_request' }));
    return p.flags.json ? pick(rows, p) : finish(rows.map((r) => [r.name, r.bucket, '12s', r.link].join('\t')).join('\n'));
  },
  'pr diff'(p) {
    const x = pullAt(p.rest[0]);
    return finish(git('diff', ...(p.flags['name-only'] ? ['--name-only'] : []), `${x.baseRefName}...${headOf(x)}`));
  },
  'pr checkout'(p) {
    const x = pullAt(p.rest[0]);
    const r = spawnSync('sh', ['-c', 'git fetch -q origin && git switch -q "$1"', 'sh', x.headRefName], { encoding: 'utf8' });
    return r.status === 0 ? finish(`Switched to branch '${x.headRefName}'`) : fail(r.stderr);
  },
  'pr comment': (p) => finish(comment(pullAt(p.rest[0]), bodyOf(p))),
  'pr edit'(p) {
    const x = pullAt(p.rest[0]);
    edit(x, { title: p.one('title'), body: bodyOf(p), addLabels: p.many('add-label'), removeLabels: p.many('remove-label'), addAssignees: p.many('add-assignee'), removeAssignees: p.many('remove-assignee') });
    return finish(`${repoUrl}/pull/${x.number}`);
  },
  'pr ready'(p) {
    const x = pullAt(p.rest[0]);
    x.isDraft = Boolean(p.flags.undo);
    wrote(`ready:${x.number}:${!x.isDraft}`);
    return finish('');
  },
  'pr merge'(p) {
    const x = pullAt(p.rest[0]);
    if (p.flags['disable-auto']) return finish('');
    mergePull(x);
    return finish(`✓ Merged pull request ${REPO}#${x.number}`);
  },

  'project list': (p) => (p.flags.format ? printJson({ projects: state.boards.map(boardJson), totalCount: state.boards.length }, p) : finish(state.boards.map((b) => `${b.number}\t${b.title}\t${b.closed ? 'closed' : 'open'}\t${b.id}`).join('\n'))),
  'project view'(p) {
    const b = boardAt(p.rest[0]);
    return p.flags.format ? printJson(boardJson(b), p) : finish(`${b.title}\n${boardJson(b).url}`);
  },
  'project field-list'(p) {
    const fields = fieldsOf(boardAt(p.rest[0]));
    return p.flags.format ? printJson({ fields, totalCount: fields.length }, p) : finish(fields.map((f) => `${f.name}\t${f.type}\t${f.id}`).join('\n'));
  },
  'project item-list'(p) {
    const b = boardAt(p.rest[0]);
    const items = Object.entries(b.items).map(([n, status]) => {
      const i = state.issues.find((x) => x.number === Number(n));
      return { id: itemId(b, n), title: i?.title, status, repository: repoUrl, labels: i?.labels ?? [], content: { type: 'Issue', number: Number(n), title: i?.title, body: i?.body, repository: REPO, url: `${repoUrl}/issues/${n}` } };
    });
    return p.flags.format ? printJson({ items, totalCount: items.length }, p) : finish(items.map((i) => `Issue\t${i.title}\t${i.content.number}\t${REPO}\t${i.id}`).join('\n'));
  },
  'project item-edit'(p) {
    setStatus(p.one('project-id'), p.one('id'), p.one('field-id'), p.one('single-select-option-id'));
    return p.flags.format ? printJson({ id: p.one('id') }, p) : finish('Edited item');
  },
};
for (const [kind, all, toJson] of [['issues', 'issues', issueJson], ['prs', 'pulls', pullJson]]) {
  commands[`search ${kind}`] = (p) => {
    p.flags.search = [p.rest.join(' ')];
    if (p.flags.merged) p.flags.state = ['merged'];
    p.flags.state ??= ['all'];
    return list(state[all], p, toJson);
  };
}

/** The options each command answers. Any other is a gap: dropping it in silence would change what the call means. */
const READS = ['json', 'jq', 'template', 'limit'];
const TEXT = ['title', 'body', 'body-file'];
const EDITS = [...TEXT, 'add-label', 'remove-label', 'add-assignee', 'remove-assignee'];
const LISTS = [...READS, 'state', 'search', 'label', 'assignee', 'author'];
const BOARDS = ['owner', 'format', 'jq', 'limit'];
const OPTIONS = {
  'auth status': [], 'repo view': READS, 'label list': READS, 'workflow list': [...READS, 'all'], 'run list': [...READS, 'branch', 'workflow', 'commit', 'status', 'event'], 'run view': [...READS, 'log', 'log-failed', 'exit-status', 'verbose'],
  'issue list': LISTS, 'issue view': [...READS, 'comments'], 'issue create': [...TEXT, 'label', 'assignee'], 'issue edit': EDITS,
  'issue comment': TEXT.slice(1), 'issue close': ['comment', 'reason'], 'issue reopen': [], 'issue develop': ['list', 'name', 'base', 'checkout'],
  'pr list': [...LISTS, 'head', 'base'], 'pr view': [...READS, 'comments'], 'pr checks': [...READS, 'required', 'watch', 'fail-fast'], 'pr diff': ['name-only'], 'pr checkout': [],
  'pr comment': TEXT.slice(1), 'pr edit': EDITS, 'pr ready': ['undo'],
  'pr merge': ['squash', 'rebase', 'merge', 'delete-branch', 'auto', 'disable-auto', 'admin', 'match-head-commit', 'subject', 'body', 'body-file'],
  'project list': [...BOARDS, 'closed'], 'project view': BOARDS, 'project field-list': BOARDS, 'project item-list': BOARDS,
  'project item-edit': [...BOARDS, 'id', 'project-id', 'field-id', 'single-select-option-id'],
  'search issues': [...LISTS, 'match', 'owner'], 'search prs': [...LISTS, 'match', 'owner', 'merged', 'head', 'base'],
};

// --- gh api ----------------------------------------------------------------------------------

const restUser = (login) => ({ login, type: login.endsWith('[bot]') ? 'Bot' : 'User' });
const restComment = (number) => (c, i) => ({ id: number * 100 + i, node_id: `IC_${number}_${i}`, user: restUser(c.author), body: c.body, created_at: c.createdAt, updated_at: c.createdAt, author_association: 'MEMBER', html_url: `${repoUrl}/issues/${number}#issuecomment-${number * 100 + i}` });
const restIssue = (i) => ({ id: 9000 + i.number, node_id: `I_${i.number}`, number: i.number, title: i.title, body: i.body, state: i.state === 'OPEN' ? 'open' : 'closed', state_reason: i.stateReason?.toLowerCase() ?? null, user: restUser(i.author), assignees: (i.assignees ?? []).map(restUser), assignee: i.assignees?.[0] ? restUser(i.assignees[0]) : null, labels: (i.labels ?? []).map(labelOf), comments: i.comments.length, created_at: i.createdAt, closed_at: i.closedAt ?? null, html_url: `${repoUrl}/issues/${i.number}` });
const restPull = (x) => ({ ...restIssue(x), node_id: `PR_${x.number}`, draft: x.isDraft ?? false, merged: x.state === 'MERGED', merged_at: x.mergedAt ?? null, mergeable: true, mergeable_state: 'clean', head: { ref: x.headRefName, sha: headOf(x) }, base: { ref: x.baseRefName, sha: git('rev-parse', x.baseRefName) }, auto_merge: null, html_url: `${repoUrl}/pull/${x.number}` });
const notFound = () => fail('gh: Not Found (HTTP 404)');
const pullWithHead = (sha) => state.pulls.find((x) => headOf(x).startsWith(sha) || x.headRefName === sha);

/** Refuses a field a route would drop. */
function only(fields, ...known) {
  const other = Object.keys(fields).find((name) => !known.includes(name));
  if (other) unsupported(`api field ${other}`);
}

/** Each route: method, path under the repo (or a whole path), and its answer. */
const routes = [
  ['GET', /^user$/, () => restUser(state.viewer)],
  ['GET', /^rate_limit$/, () => ({ resources: { core: { limit: 5000, remaining: 4990 }, graphql: { limit: 5000, remaining: 4990 } } })],
  ['GET', /^$/, () => ({ name: state.repo.name, full_name: REPO, default_branch: 'main', private: true, allow_squash_merge: true, allow_rebase_merge: true, allow_merge_commit: false })],
  ['GET', /^issues$/, (_, f) => state.issues.filter((i) => inState(i, f.state)).map(restIssue)],
  ['POST', /^issues$/, (_, f) => only(f, 'title', 'body', 'labels[]') ?? restIssue(issueAt(String(createIssue({ title: f.title, body: f.body ?? '', labels: f['labels[]'] ?? [] }))))],
  ['GET', /^issues\/(\d+)$/, ([n]) => restIssue(state.issues.find((i) => i.number === Number(n)) ?? state.pulls.find((x) => x.number === Number(n)) ?? notFound())],
  ['PATCH', /^issues\/(\d+)$/, ([n], f) => {
    only(f, 'title', 'body', 'state', 'state_reason', 'assignees[]');
    const i = issueAt(n);
    if (f.state === 'open') unsupported('api PATCH issues state=open');
    if (f.state === 'closed') close(i, f.state_reason);
    else edit(i, { title: f.title, body: f.body, addAssignees: f['assignees[]'] ?? [] });
    return restIssue(i);
  }],
  ['GET', /^issues\/(\d+)\/comments$/, ([n]) => {
    read(`comments:${n}`);
    return (state.issues.find((i) => i.number === Number(n)) ?? pullAt(n)).comments.map(restComment(Number(n)));
  }],
  ['POST', /^issues\/(\d+)\/comments$/, ([n], f) => {
    const target = state.issues.find((i) => i.number === Number(n)) ?? pullAt(n);
    comment(target, f.body);
    return restComment(target.number)(target.comments.at(-1), target.comments.length - 1);
  }],
  ['POST', /^issues\/(\d+)\/assignees$/, ([n], f) => { edit(issueAt(n), { addAssignees: f['assignees[]'] ?? [] }); return restIssue(issueAt(n)); }],
  ['GET', /^issues\/(\d+)\/(timeline|events|sub_issues|dependencies\/\w+)$/, () => []],
  ['GET', /^pulls$/, (_, f) => state.pulls.filter((x) => inState(x, f.state)).map(restPull)],
  ['GET', /^pulls\/(\d+)$/, ([n]) => restPull(pullAt(n))],
  ['PATCH', /^pulls\/(\d+)$/, ([n], f) => { only(f, 'title', 'body'); edit(pullAt(n), { title: f.title, body: f.body }); return restPull(pullAt(n)); }],
  ['PUT', /^pulls\/(\d+)\/merge$/, ([n], f) => {
    only(f, 'sha', 'merge_method', 'commit_title', 'commit_message');
    const x = pullAt(n);
    if (x.state !== 'OPEN') fail('gh: Pull Request is not mergeable (HTTP 405)');
    if (f.sha && f.sha !== headOf(x)) fail('gh: Head branch was modified. Review and try the merge again. (HTTP 409)');
    mergePull(x);
    return { merged: true, message: 'Pull Request successfully merged' };
  }],
  ['GET', /^pulls\/(\d+)\/(comments|reviews|requested_reviewers)$/, ([n, what]) => { read(`${what}:${n}`); return what === 'requested_reviewers' ? { users: [], teams: [] } : []; }],
  ['GET', /^pulls\/(\d+)\/commits$/, ([n]) => commitsOf(pullAt(n)).map((c) => ({ sha: c.oid, commit: { message: c.messageHeadline } }))],
  ['GET', /^pulls\/(\d+)\/files$/, ([n]) => filesOf(pullAt(n)).map((f) => ({ filename: f.path, additions: f.additions, deletions: f.deletions, status: 'modified' }))],
  ['GET', /^commits\/([^/]+)\/check-(?:runs|suites)$/, ([sha]) => {
    const runs = (pullWithHead(sha)?.checks ?? []).map((c) => ({ name: c.name, status: 'completed', conclusion: c.conclusion.toLowerCase(), head_sha: sha }));
    return { total_count: runs.length, check_runs: runs, check_suites: [] };
  }],
  ['GET', /^commits\/([^/]+)\/status(?:es)?$/, () => ({ state: 'success', statuses: [], total_count: 0 })],
  ['GET', /^collaborators\/([^/]+)\/permission$/, ([login]) => ({ permission: 'write', role_name: 'write', user: restUser(login) })],
  ['GET', /^branches\/([^/]+)$/, ([name]) => {
    const sha = git('for-each-ref', '--format=%(objectname)', `refs/heads/${name}`);
    return sha ? { name, protected: false, commit: { sha } } : notFound();
  }],
  ['GET', /^branches\/([^/]+)\/protection/, () => fail('gh: Branch not protected (HTTP 404)')],
  ['GET', /^rules\/branches\/([^/]+)$/, () => []],
  ['GET', /^rulesets$/, () => []],
];

function api(args) {
  // On `gh api`, -f and -F are both fields, and -H is a header.
  const p = parse(args, { f: 'raw-field', F: 'field', q: 'jq', X: 'method', H: 'header', i: 'include', t: 'template', p: 'preview' }, new Set(['paginate', 'slurp', 'silent', 'include', 'verbose']));
  const fields = {};
  for (const [kind, raw] of [...(p.flags['raw-field'] ?? []).map((v) => ['raw', v]), ...(p.flags.field ?? []).map((v) => ['typed', v])]) {
    const at = raw.indexOf('=');
    const key = raw.slice(0, at);
    let value = raw.slice(at + 1);
    if (kind === 'typed') {
      if (value.startsWith('@')) value = value === '@-' ? stdin() : readFileSync(value.slice(1), 'utf8');
      else if (/^-?\d+$/.test(value)) value = Number(value);
      else if (/^(true|false|null)$/.test(value)) value = JSON.parse(value);
    }
    if (key.endsWith('[]')) (fields[key] ??= []).push(value);
    else fields[key] = value;
  }
  if (p.flags.input) {
    const given = JSON.parse(p.one('input') === '-' ? stdin() : readFileSync(p.one('input'), 'utf8'));
    for (const [k, v] of Object.entries(given)) fields[Array.isArray(v) && p.rest[0] !== 'graphql' ? `${k}[]` : k] = v;
  }
  if (p.rest[0] === 'graphql') {
    const { query, variables, ...rest } = fields;
    return printJson({ data: graphql(query ?? '', variables ?? rest) }, p);
  }
  const [path, search] = p.rest[0].replace(/^https:\/\/api\.github\.com/, '').replace(/^\//, '').split('?');
  for (const [k, v] of new URLSearchParams(search ?? '')) fields[k] ??= v;
  const inRepo = path.replace(/^repos\/([^/]+\/[^/]+)\/?/, (_, name) => ([REPO, '{owner}/{repo}', ':owner/:repo'].includes(name) ? '' : notFound()));
  const method = (p.one('method') ?? (p.flags.field || p.flags['raw-field'] || p.flags.input ? 'POST' : 'GET')).toUpperCase();
  for (const [m, re, answer] of routes) {
    const hit = m === method && re.exec(inRepo);
    if (hit) return printJson(answer(hit.slice(1), fields), p);
  }
  return unsupported(`api ${method} ${path}`);
}

// --- GraphQL: enough of it to run the queries the skills write, over the same objects -----------

function parseQuery(source, variables) {
  // Comments are matched after strings, so a `#23` inside a string stays.
  const tokens = (source.match(/"""[\s\S]*?"""|"(?:\\.|[^"\\])*"|#[^\n]*|\.\.\.|[A-Za-z_]\w*|-?\d+(?:\.\d+)?|[{}()[\]:$!=@|]/g) ?? []).filter((t) => !t.startsWith('#'));
  let at = 0;
  const peek = () => tokens[at];
  const next = () => tokens[at++];
  const want = (t) => (peek() === t ? next() : fail(`gh: Parse error on "${peek() ?? 'end of file'}", expected "${t}"`));
  const value = () => {
    const t = next() ?? fail('gh: Expected a value, got end of file');
    if (t === '$') return variables[next()];
    if (t === '[') { const out = []; while (peek() !== ']') out.push(value()); next(); return out; }
    if (t === '{') { const out = {}; while (peek() !== '}') { const k = next(); want(':'); out[k] = value(); } next(); return out; }
    if (t.startsWith('"""')) return t.slice(3, -3).trim();
    if (t.startsWith('"')) return JSON.parse(t);
    if (/^-?\d/.test(t)) return Number(t);
    return { true: true, false: false, null: null }[t] ?? t;
  };
  const args = () => {
    const out = {};
    if (peek() !== '(') return out;
    next();
    while (peek() !== ')') { const k = next(); want(':'); out[k] = value(); }
    next();
    return out;
  };
  const selection = () => {
    want('{');
    const out = [];
    while (peek() !== '}') {
      if (peek() === undefined) fail('gh: Expected one of SCHEMA, SCALAR, … got end of file');
      if (peek() === '...') {
        next();
        if (peek() === 'on') { next(); const on = next(); out.push({ on, fields: selection() }); } else if (peek() === '{') out.push({ on: null, fields: selection() });
        else out.push({ spread: next() });
        continue;
      }
      let name = next();
      let alias = name;
      if (peek() === ':') { next(); name = next(); }
      const given = args();
      out.push({ name, alias, args: given, fields: peek() === '{' ? selection() : null });
    }
    next();
    return out;
  };
  const fragments = {};
  let root;
  while (at < tokens.length) {
    if (peek() === 'fragment') { next(); const name = next(); next(); const on = next(); fragments[name] = { on, fields: selection() }; continue; }
    while (peek() !== '{' && at < tokens.length) {
      // The operation's own variable list says nothing the call does not.
      if (peek() === '(') { while (at < tokens.length && next() !== ')'); } else next();
    }
    root = selection();
  }
  return { root: root ?? fail('gh: A query attribute must be specified and must be a string.'), fragments };
}

const conn = (nodes) => ({ nodes, edges: nodes.map((node) => ({ node, cursor: 'c' })), totalCount: nodes.length, pageInfo: { hasNextPage: false, hasPreviousPage: false, endCursor: null, startCursor: null } });
const typed = (type, fields) => Object.defineProperty(fields, 'is', { value: type, enumerable: false });
const actor = (login) => typed('User', { login, name: login, id: `U_${login}` });

const gqlOption = (b, name) => typed('ProjectV2ItemFieldSingleSelectValue', { name, optionId: option(b, name).id, field: gqlField(fieldsOf(b)[1]) });
const gqlField = (f) => f && typed(f.type, { id: f.id, name: f.name, dataType: f.options ? 'SINGLE_SELECT' : 'TITLE', ...(f.options ? { options: f.options } : {}) });
const gqlItem = (b, number) => typed('ProjectV2Item', {
  id: itemId(b, number), type: 'ISSUE', isArchived: false,
  project: () => gqlBoard(b), content: () => gqlIssue(state.issues.find((i) => i.number === Number(number))),
  fieldValueByName: ({ name }) => (name === 'Status' ? gqlOption(b, b.items[number]) : null),
  fieldValues: () => conn([gqlOption(b, b.items[number])]),
});
const gqlBoard = (b) => typed('ProjectV2', {
  id: b.id, number: b.number, title: b.title, closed: b.closed ?? false, url: boardJson(b).url, public: false,
  field: ({ name }) => gqlField(fieldsOf(b).find((f) => f.name === name)) ?? null, fields: () => conn(fieldsOf(b).map(gqlField)),
  items: () => conn(Object.keys(b.items).map((n) => gqlItem(b, n))),
});
const gqlComments = (x) => ({ last } = {}) => {
  read(`comments:${x.number}`);
  const all = x.comments.map((c, i) => typed('IssueComment', { id: `IC_${x.number}_${i}`, databaseId: x.number * 100 + i, body: c.body, createdAt: c.createdAt, author: actor(c.author), url: `${repoUrl}/issues/${x.number}#issuecomment-${x.number * 100 + i}` }));
  return conn(last ? all.slice(-last) : all);
};
const common = (x, kind) => ({
  number: x.number, title: x.title, body: x.body, state: x.state, closed: x.state !== 'OPEN', closedAt: x.closedAt ?? null, createdAt: x.createdAt, url: `${repoUrl}/${kind}/${x.number}`,
  author: actor(x.author), assignees: () => conn((x.assignees ?? []).map(actor)), labels: () => conn((x.labels ?? []).map(labelOf)), comments: gqlComments(x),
  projectItems: () => conn(cardsOf(x.number).map((c) => gqlItem(c.board, x.number))),
});
const gqlIssue = (i) => i && typed('Issue', { id: `I_${i.number}`, ...common(i, 'issues'), stateReason: i.stateReason ?? null, parent: null, blockedBy: () => conn([]), blocking: () => conn([]), subIssues: () => conn([]), timelineItems: () => conn([]), linkedBranches: () => conn((i.branches ?? []).map((name) => ({ ref: { name } }))), closedByPullRequestsReferences: () => conn(state.pulls.filter((x) => closes(x).includes(i.number)).map(gqlPull)) });
const gqlPull = (x) => x && typed('PullRequest', {
  id: `PR_${x.number}`, ...common(x, 'pull'), isDraft: x.isDraft ?? false, merged: x.state === 'MERGED', mergedAt: x.mergedAt ?? null, mergeable: 'MERGEABLE', mergeStateStatus: 'CLEAN',
  headRefName: x.headRefName, baseRefName: x.baseRefName, headRefOid: () => headOf(x), baseRefOid: () => git('rev-parse', x.baseRefName), reviewDecision: null, autoMergeRequest: null,
  reviewThreads: () => { read(`threads:${x.number}`); return conn([]); }, reviews: () => { read(`reviews:${x.number}`); return conn([]); }, latestReviews: () => conn([]), reviewRequests: () => conn([]),
  closingIssuesReferences: () => conn(closes(x).map((n) => gqlIssue(state.issues.find((i) => i.number === n))).filter(Boolean)),
  statusCheckRollup: () => rollup(x), files: () => conn(filesOf(x)),
  commits: ({ last }) => conn(commitsOf(x).slice(last ? -last : 0).map((c, i, all) => ({ commit: { oid: c.oid, messageHeadline: c.messageHeadline, committedDate: c.committedDate, statusCheckRollup: () => (i === all.length - 1 ? rollup(x) : null) } }))),
});
const rollup = (x) => ({ state: x.checks.every((c) => c.conclusion === 'SUCCESS') ? 'SUCCESS' : 'FAILURE', contexts: () => conn(x.checks.map((c) => typed('CheckRun', { name: c.name, status: 'COMPLETED', conclusion: c.conclusion, isRequired: () => false, detailsUrl: checkOf(c).detailsUrl }))) });

const openBoards = () => conn(state.boards.map(gqlBoard));
const owner = (type) => () => typed(type, { login: state.repo.owner, id: 'O_1', projectV2: ({ number }) => gqlBoard(boardAt(number)), projectsV2: openBoards, repository: () => gqlRepo() });
const gqlRepo = () => typed('Repository', {
  id: 'R_1', name: state.repo.name, nameWithOwner: REPO, url: repoUrl, owner: owner('Organization'), defaultBranchRef: { name: 'main', target: () => ({ oid: git('rev-parse', 'main') }), branchProtectionRule: null },
  issue: ({ number }) => gqlIssue(issueAt(String(number))), issues: () => conn(state.issues.map(gqlIssue)),
  pullRequest: ({ number }) => gqlPull(pullAt(String(number))), pullRequests: () => conn(state.pulls.map(gqlPull)),
  issueOrPullRequest: ({ number }) => gqlIssue(state.issues.find((i) => i.number === number)) ?? gqlPull(pullAt(String(number))),
  projectsV2: openBoards, projectV2: ({ number }) => gqlBoard(boardAt(number)), labels: () => conn(state.labels.map(labelOf)),
});

const query = {
  viewer: () => actor(state.viewer),
  repository: ({ owner: o, name }) => (`${o}/${name}` === REPO ? gqlRepo() : fail(`gh: Could not resolve to a Repository with the name '${o}/${name}'.`)),
  organization: owner('Organization'),
  repositoryOwner: owner('Organization'),
  user: () => fail(`gh: Could not resolve to a User with the login of '${state.repo.owner}'.`),
  node({ id }) {
    const [kind, a, b] = String(id).split('_');
    if (kind === 'PVTI') return gqlItem(boardAt(a), b);
    if (kind === 'I') return gqlIssue(issueAt(a));
    if (kind === 'PR') return gqlPull(pullAt(a));
    const found = state.boards.find((x) => x.id === id);
    return found ? gqlBoard(found) : fail(`gh: Could not resolve to a node with the global id of '${id}'`);
  },
};
const mutation = {
  updateProjectV2ItemFieldValue({ input }) {
    setStatus(input.projectId, input.itemId, input.fieldId, input.value?.singleSelectOptionId);
    return { projectV2Item: query.node({ id: input.itemId }), clientMutationId: null };
  },
  addComment({ input }) {
    const target = input.subjectId.startsWith('PR_') ? pullAt(input.subjectId.slice(3)) : issueAt(input.subjectId.slice(2));
    comment(target, input.body);
    return { commentEdge: () => gqlComments(target)().edges.at(-1), clientMutationId: null };
  },
};

function graphql(source, variables) {
  const { root, fragments } = parseQuery(source, variables);
  const resolve = (value, fields) => {
    if (value === null || value === undefined) return null;
    if (Array.isArray(value)) return value.map((v) => resolve(v, fields));
    if (!fields) return value;
    const out = {};
    const take = (list_) => {
      for (const f of list_) {
        const part = f.spread ? fragments[f.spread] : f;
        if (!f.name) {
          // `... on Node` and the other interfaces match any object; a concrete type must be the object's.
          if (!part.on || part.on === value.is || /^(Node|Actor|Closable|Labelable|Assignable|Comment|ProjectV2FieldCommon|ProjectV2ItemFieldValueCommon|ProjectV2Owner|RepositoryOwner)$/.test(part.on)) take(part.fields);
        } else if (f.name === '__typename') out[f.alias] = value.is ?? 'Object';
        else if (!(f.name in value)) {
          call.unsupported = `graphql ${value.is ?? 'object'}.${f.name}`;
          fail(`gh: Field '${f.name}' doesn't exist on type '${value.is ?? 'Object'}'`);
        } else out[f.alias] = resolve(typeof value[f.name] === 'function' ? value[f.name](f.args) : value[f.name], f.fields);
      }
    };
    take(fields);
    return out;
  };
  return resolve(/^\s*mutation\b/.test(source.replace(/#[^\n]*/g, '')) ? mutation : query, root);
}

// --- Run -------------------------------------------------------------------------------------

function run() {
  if (argv[0] === '--version' || argv[0] === 'version') finish('gh version 2.96.0 (2026-07-02)');
  if (argv[0] === 'api') api(argv.slice(1));
  const name = argv.slice(0, 2).join(' ');
  // On `issue close`, --comment takes the text; on the reads, -c is the switch that shows comments.
  const p = name === 'issue close'
    ? parse(argv.slice(2), { ...SHORT, c: 'comment' }, new Set([...SWITCHES].filter((s) => s !== 'comment')))
    : parse(argv.slice(2));
  if (p.flags.help || argv[0] === 'help' || argv.length < 2) finish(`Commands: api, ${Object.keys(commands).join(', ')}`);
  const elsewhere = p.one('repo');
  if (elsewhere && elsewhere.replace(/^https:\/\/github\.com\//, '') !== REPO) fail(`GraphQL: Could not resolve to a Repository with the name '${elsewhere}'. (repository)`);
  if (!Object.hasOwn(commands, name)) unsupported(name);
  const other = Object.keys(p.flags).find((f) => f !== 'repo' && !OPTIONS[name].includes(f));
  if (other) unsupported(`${name} --${other}`);
  commands[name](p);
}

/** Runs a step to its answer: every way out writes the log, a mistake of ours included. */
function settle(step) {
  try {
    step();
  } catch (error) {
    if (error instanceof Finished) return;
    if (error.code === 'ENOENT') settle(() => fail(`open ${error.path}: no such file or directory`));
    else settle(() => unsupported(`${argv.slice(0, 2).join(' ')}: ${error.message.split('\n')[0]}`));
  }
}
settle(run);
