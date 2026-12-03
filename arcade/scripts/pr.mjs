#!/usr/bin/env node
// Opens a pull request with the fix that was made on the canvas.
//
//   node arcade/scripts/pr.mjs --dry-run     shows what would change, and stops
//   node arcade/scripts/pr.mjs               makes a branch, pushes it, opens the pull request
//
// It asks the canvas for the project as it is now, and puts those files in arcade/app on a
// new branch made from origin/main. It works in a separate folder (a git worktree), so the
// files you have open are not touched. The pull request then runs .github/workflows/arcade.yml.
//
//   --from URL     the canvas to read. Default: http://127.0.0.1:4185
//   --title TEXT   the title of the pull request
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OWNER = 'arigsela';              // the account that owns the remote. See CLAUDE.md
const APP = 'arcade/app';
// Files the canvas makes that are not part of the app.
const LEAVE_OUT = new Set(['explanation.html', 'CLAUDE.md']);
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const DRY = args.includes('--dry-run');
const FROM = opt('--from', 'http://127.0.0.1:4185').replace(/\/$/, '');
const TITLE = opt('--title', 'Tap Rush: sort the board by number, and take the key out of the code');
const run = (cmd, a, cwd = REPO) => execFileSync(cmd, a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const stop = (why) => { console.error(`Stopped: ${why}`); process.exit(1); };

const res = await fetch(`${FROM}/api/project`).catch(() => null);
if (!res) stop(`no canvas answers at ${FROM}. Is it running?`);
const project = await res.json();
if (!res.ok) stop(project.error || `the canvas answered ${res.status}.`);
const names = Object.keys(project.files).filter((f) => !LEAVE_OUT.has(f)).sort();
// A file name from the canvas must stay inside arcade/app.
for (const f of [...names, ...project.deleted]) if (path.isAbsolute(f) || f.split('/').some((part) => part === '..' || part === '' || part.startsWith('.'))) stop(`"${f}" is not a file name this script will write.`);

// What differs from a folder that holds the app: [status, file] for each file.
function changesAgainst(dir) {
  const out = [];
  for (const f of names) {
    const old = fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : null;
    if (old !== project.files[f]) out.push([old === null ? 'new    ' : 'changed', f]);
  }
  for (const f of project.deleted) if (fs.existsSync(path.join(dir, f))) out.push(['deleted', f]);
  return out;
}

if (DRY) {
  const list = changesAgainst(path.join(REPO, APP));
  console.log(list.length ? `The pull request would change ${list.length} file${list.length === 1 ? '' : 's'} in ${APP}:` : `Nothing differs from ${APP}. There is nothing to send.`);
  for (const [status, f] of list) console.log(`  ${status}  ${f}`);
  if (project.skipped.length) console.log(`Left out, not text or too long: ${project.skipped.join(', ')}`);
  console.log('Dry run: no branch, no push, no pull request.');
  process.exit(0);
}

let login = '';
try { login = run('gh', ['api', 'user', '--jq', '.login']); } catch { stop('gh is not logged in. Run: gh auth login'); }
if (login !== OWNER) stop(`gh is logged in as ${login}, not ${OWNER}. Run: gh auth switch --user ${OWNER}`);

run('git', ['fetch', 'origin', 'main']);
const branch = `arcade-fix-${new Date().toISOString().replace(/[-:T]/g, '').slice(4, 12)}`;
const tree = fs.mkdtempSync(path.join(os.tmpdir(), 'arcade-pr-'));
run('git', ['worktree', 'add', '-b', branch, tree, 'origin/main']);
let url = '';
try {
  const app = path.join(tree, APP);
  if (!fs.existsSync(app)) stop(`${APP} is not on origin/main yet. Commit and push the arcade folder first.`);
  const list = changesAgainst(app);
  if (!list.length) stop(`the canvas has the same files as ${APP} on main. There is nothing to send.`);
  for (const [status, f] of list) {
    if (status === 'deleted') { fs.rmSync(path.join(app, f)); continue; }
    fs.mkdirSync(path.dirname(path.join(app, f)), { recursive: true });
    fs.writeFileSync(path.join(app, f), project.files[f]);
  }
  run('git', ['add', '--', APP], tree);
  run('git', ['commit', '-m', TITLE], tree);
  // The push uses the account gh is logged in as, checked above. The keychain may hold another one.
  run('git', ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential', 'push', '-u', 'origin', branch], tree);
  const body = ['The fix from the workshop canvas.', '', 'Files:', ...list.map(([status, f]) => `- ${status.trim()}: \`${APP}/${f}\``), '',
    'The workflow **Arcade checks** runs the tests and looks for a secret written in the code. Merge when both are green.'].join('\n');
  url = run('gh', ['pr', 'create', '--base', 'main', '--head', branch, '--title', TITLE, '--body', body], tree);
  console.log(`Pull request: ${url}`);
  console.log(`Watch the checks:  gh pr checks ${branch} --watch`);
  console.log(`Merge it:          gh pr merge ${branch} --squash`);
  console.log('Then deploy:       arcade/scripts/deploy.sh');
} finally {
  run('git', ['worktree', 'remove', '--force', tree]);
}
