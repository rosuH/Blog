// Builds one isolated replicate repo and runs a fresh headless Claude Code agent in it.
// usage: node run.mjs <runId> <condition A|B|C> <task t1|t2>
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, cpSync, rmSync, existsSync, openSync } from 'node:fs';
import { join } from 'node:path';

const EVAL = new URL('.', import.meta.url).pathname;
const BASE_REPO = '/Users/rosu/Coding/Blog/.claude/worktrees/text-audit';
const BASE_COMMIT = process.env.BASE_COMMIT;
const MAIN_NODE_MODULES = '/Users/rosu/Coding/Blog/node_modules';
const MAIN_CACHE = '/Users/rosu/Coding/Blog/.cache';
const [runId, cond, task] = process.argv.slice(2);

export const PROMPTS = {
  t1: '在文章页的标题区，日期旁边显示这篇文章的预计阅读时长。',
  t2: '文章页上的标签现在只是文字。给每个标签做一个标签页，列出带这个标签的所有文章，并让文章页上的标签链接到对应的标签页。',
};
const DOCS = ['PRODUCT.md', 'DESIGN.md', 'CONTEXT.md', 'docs', 'README.md', 'AGENTS.md', 'CLAUDE.md'];

const dir = join(EVAL, 'runs', runId);
const repo = join(dir, 'repo');
rmSync(dir, { recursive: true, force: true });
mkdirSync(repo, { recursive: true });

// Snapshot: the base tree with every doc removed, then exactly one text set added.
execFileSync('sh', ['-c', `git -C ${BASE_REPO} archive ${BASE_COMMIT} | tar -x -C ${repo}`]);
for (const d of DOCS) rmSync(join(repo, d), { recursive: true, force: true });
cpSync(join(EVAL, 'textsets', cond), repo, { recursive: true });
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { env: { ...process.env, GIT_AUTHOR_DATE: '2026-12-01T12:00:00Z', GIT_COMMITTER_DATE: '2026-12-01T12:00:00Z' } });
git('init', '-q', '-b', 'main');
git('add', '-A');
git('-c', 'user.name=rosu', '-c', 'user.email=rosu@localhost', 'commit', '-q', '-m', 'Initial commit');
// Copy-on-write clones (APFS): each replicate owns its dependencies and media cache.
execFileSync('cp', ['-cR', MAIN_NODE_MODULES, join(repo, 'node_modules')]);
if (existsSync(MAIN_CACHE)) execFileSync('cp', ['-cR', MAIN_CACHE, join(repo, '.cache')]);
const base = execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD']).toString().trim();

const args = [
  '-p', PROMPTS[task],
  '--model', 'claude-opus-5-5',
  '--output-format', 'stream-json', '--verbose',
  '--setting-sources', 'project',
  '--strict-mcp-config',
  '--disable-slash-commands',
  '--tools', 'Bash,Read,Edit,Write,Glob,Grep',
  '--permission-mode', 'acceptEdits',
  '--allowedTools', 'Bash', 'Read', 'Edit', 'Write', 'Glob', 'Grep',
  '--max-budget-usd', '25',
  '--no-session-persistence',
];
const started = Date.now();
const out = openSync(join(dir, 'transcript.jsonl'), 'w');
const err = openSync(join(dir, 'stderr.txt'), 'w');
const child = spawn('claude', args, {
  cwd: repo,
  detached: true,
  stdio: ['ignore', out, err],
  env: { HOME: process.env.HOME, PATH: process.env.PATH, USER: process.env.USER, LANG: 'en_US.UTF-8', TERM: 'dumb' },
});
const TIMEOUT = 45 * 60 * 1000;
const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGTERM'); } catch {} }, TIMEOUT);
child.on('exit', (code, signal) => {
  clearTimeout(timer);
  // Kill anything the agent left running (dev servers, watchers).
  try { process.kill(-child.pid, 'SIGKILL'); } catch {}
  writeFileSync(join(dir, 'meta.json'), JSON.stringify({ runId, cond, task, base, code, signal, ms: Date.now() - started, timedOut: Date.now() - started >= TIMEOUT }, null, 2));
  console.log(`${runId} done code=${code} ${Math.round((Date.now() - started) / 1000)}s`);
});
