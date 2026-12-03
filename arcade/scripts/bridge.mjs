#!/usr/bin/env node
// The bridge: lets the buttons on the canvas open the pull request, merge it and deploy.
//
//   node arcade/scripts/bridge.mjs            then open the address it prints
//
// The canvas runs in a container with no GitHub login, on purpose: the AI must not be able
// to push to the repo. This small server runs on your own computer, where git, gh and
// docker are. It does four fixed things and nothing else:
//
//   Open pull request   runs arcade/scripts/pr.mjs
//   Checks              asks GitHub for the checks of that pull request
//   Merge               gh pr merge --squash
//   Deploy              runs arcade/scripts/deploy.sh
//
// It listens on this computer only. Every request needs a token. The token is in the file
// .bridge-token, which git ignores, and in the address this prints: the canvas page keeps it
// in the browser. The AI on the canvas never sees it, so it cannot press these buttons.
//
//   --open      opens the canvas in the browser
//   --dry-run   the pull request button only shows what would change. Merge and Deploy are off
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const PORT = Number(process.env.BRIDGE_PORT || 4186);
const CANVAS = (process.env.BRIDGE_CANVAS || 'http://127.0.0.1:4185').replace(/\/$/, '');
const APP = (process.env.BRIDGE_APP || 'http://127.0.0.1:4184').replace(/\/$/, '');
const GH_REPO = 'arigsela/innovate-2026';
const DRY = process.argv.includes('--dry-run');
// Only the canvas page may call the bridge from a browser.
const ORIGINS = new Set([CANVAS, CANVAS.replace('127.0.0.1', 'localhost')]);

const TOKEN_FILE = path.join(REPO, '.bridge-token');
let TOKEN = '';
try { TOKEN = fs.readFileSync(TOKEN_FILE, 'utf8').trim(); } catch { TOKEN = ''; }
if (TOKEN.length < 20) { TOKEN = crypto.randomBytes(18).toString('hex'); fs.writeFileSync(TOKEN_FILE, TOKEN + '\n', { mode: 0o600 }); }
const sameToken = (given) => {
  const a = crypto.createHash('sha256').update(String(given || '')).digest(), b = crypto.createHash('sha256').update(TOKEN).digest();
  return crypto.timingSafeEqual(a, b);
};

// What the page shows. One action runs at a time.
const state = { dry: DRY, busy: '', log: '', error: '', pr: null, backup: null, checks: [], merged: false, triage: '', deploy: null, live: null };
const say = (text) => { state.log = (state.log + text).slice(-6000); };
const gh = (args) => new Promise((resolve) => execFile('gh', args, { cwd: REPO, encoding: 'utf8', timeout: 30_000 }, (err, out, errOut) => resolve({ ok: !err, out: String(out || ''), err: String(errOut || (err && err.message) || '') })));

// Runs one command, adds what it prints to the log, and gives back all of it.
function runLogged(cmd, args) {
  return new Promise((resolve) => {
    // The log shows short names: node, and paths from the top of the repo.
    const short = (x) => (x === process.execPath ? 'node' : path.isAbsolute(x) ? path.relative(REPO, x) : x);
    say(`$ ${[cmd, ...args].map(short).join(' ')}\n`);
    const child = spawn(cmd, args, { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] });
    let all = '';
    const take = (d) => { all += d; say(String(d)); };
    child.stdout.on('data', take); child.stderr.on('data', take);
    child.on('error', (err) => { say(`${err.message}\n`); resolve({ ok: false, all }); });
    child.on('close', (code) => resolve({ ok: code === 0, all }));
  });
}

// A pull request that is already open, such as the backup from the day before.
async function findOpen() {
  const r = await gh(['pr', 'list', '--repo', GH_REPO, '--state', 'open', '--limit', '20', '--json', 'number,url,title,headRefName']);
  if (!r.ok) return;
  let list = [];
  try { list = JSON.parse(r.out); } catch { list = []; }
  const pr = list.find((x) => String(x.headRefName).startsWith('arcade-fix-'));
  // It is only offered: the Pull request tab has a link to use it. A new one can still be opened.
  state.backup = pr ? { number: pr.number, url: pr.url, title: pr.title, branch: pr.headRefName } : null;
}

let checkedAt = 0;
async function refreshChecks() {
  if (!state.pr || state.merged || Date.now() - checkedAt < 4000) return;
  checkedAt = Date.now();
  // A pull request that was closed on GitHub is forgotten, so a new one can be opened. One
  // that was merged there counts as merged here.
  const v = await gh(['pr', 'view', String(state.pr.number), '--repo', GH_REPO, '--json', 'state,labels']);
  let now = '';
  try {
    const seen = JSON.parse(v.out);
    now = seen.state;
    // What the triage agent decided: it labels the pull request.
    const names = (seen.labels || []).map((l) => l.name);
    state.triage = names.includes('triage:auto-merge') ? 'auto' : names.includes('triage:needs-human') ? 'human' : '';
  } catch { now = ''; }
  if (now === 'CLOSED') { state.pr = null; state.checks = []; return; }
  if (now === 'MERGED') { state.merged = true; return; }
  // gh ends with an error while a check is still running or has failed. The list is still printed.
  const r = await gh(['pr', 'checks', String(state.pr.number), '--repo', GH_REPO, '--json', 'name,bucket,link']);
  let list = null;
  try { list = JSON.parse(r.out); } catch { list = null; }
  if (Array.isArray(list)) state.checks = list.map((c) => ({ name: String(c.name), state: ['pass', 'fail', 'pending', 'skipping', 'cancel'].includes(c.bucket) ? c.bucket : 'pending', link: String(c.link || '') }));
}
async function refreshLive() {
  const res = await fetch(`${APP}/api/health`, { signal: AbortSignal.timeout(1500) }).catch(() => null);
  state.live = res && res.ok ? await res.json().catch(() => null) : null;
}

async function openPr() {
  state.busy = 'pr'; state.error = ''; state.log = '';
  const r = await runLogged(process.execPath, [path.join(HERE, 'pr.mjs'), '--from', CANVAS, ...(DRY ? ['--dry-run'] : [])]);
  const url = /Pull request: (\S+)/.exec(r.all), branch = /gh pr checks (\S+) --watch/.exec(r.all);
  if (r.ok && url && branch) {
    state.pr = { number: Number(url[1].split('/').pop()), url: url[1], title: '', branch: branch[1] };
    state.checks = []; state.merged = false; state.triage = ''; state.deploy = null; checkedAt = 0;
    const v = await gh(['pr', 'view', String(state.pr.number), '--repo', GH_REPO, '--json', 'title']);
    try { state.pr.title = JSON.parse(v.out).title; } catch { /* the title is only for show */ }
  } else if (!r.ok) state.error = (/Stopped: (.*)/.exec(r.all) || [])[1] || 'The pull request was not opened. Read the log.';
  state.busy = '';
}
async function merge() {
  state.busy = 'merge'; state.error = ''; state.log = '';
  const r = await runLogged('gh', ['pr', 'merge', String(state.pr.number), '--repo', GH_REPO, '--squash']);
  if (r.ok) state.merged = true; else state.error = 'The merge did not work. Read the log.';
  state.busy = '';
}
async function deploy() {
  state.busy = 'deploy'; state.error = ''; state.log = '';
  const r = await runLogged(path.join(HERE, 'deploy.sh'), []);
  const live = /Live: (\{.*\})/.exec(r.all);
  let version = '';
  try { version = live ? JSON.parse(live[1]).version : ''; } catch { version = ''; }
  state.deploy = { ok: r.ok, version };
  if (!r.ok) state.error = 'The deploy did not work. Read the log.';
  state.busy = '';
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  const head = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin' };
  if (ORIGINS.has(origin)) { head['access-control-allow-origin'] = origin; head['access-control-allow-headers'] = 'x-bridge-token'; head['access-control-allow-methods'] = 'GET, POST'; }
  const json = (status, value) => { res.writeHead(status, head); res.end(JSON.stringify(value)); };
  if (req.method === 'OPTIONS') return json(ORIGINS.has(origin) ? 204 : 403, {});
  // A request from a browser must come from the canvas page. Every request needs the token.
  if (origin && !ORIGINS.has(origin)) return json(403, { error: 'Only the canvas page may call the bridge.' });
  if (!sameToken(req.headers['x-bridge-token'])) return json(401, { error: 'The token is missing or wrong. Open the address the bridge printed when it started.' });
  const p = new URL(req.url, 'http://localhost').pathname;
  try {
    if (req.method === 'GET' && p === '/status') {
      if (!state.busy) await Promise.all([refreshChecks(), refreshLive()]);
      return json(200, state);
    }
    if (req.method !== 'POST') return json(404, { error: 'Not found' });
    if (state.busy) return json(409, { error: 'Something is still running. Wait for it.' });
    if (p === '/pr') {
      if (state.pr && !state.merged) return json(409, { error: 'A pull request is already open. Merge it first.' });
      openPr(); return json(200, { ok: true });
    }
    // Use the pull request that was already open, such as the backup, in place of a new one.
    if (p === '/adopt') {
      if (!state.backup) return json(400, { error: 'There is no open pull request to use.' });
      state.pr = state.backup; state.backup = null; state.checks = []; state.merged = false; state.triage = ''; state.deploy = null; checkedAt = 0;
      return json(200, { ok: true });
    }
    if (p === '/merge') {
      if (DRY) return json(400, { error: 'The bridge was started with --dry-run. Merge is off.' });
      if (!state.pr || state.merged) return json(400, { error: 'There is no open pull request.' });
      merge(); return json(200, { ok: true });
    }
    if (p === '/deploy') {
      if (DRY) return json(400, { error: 'The bridge was started with --dry-run. Deploy is off.' });
      deploy(); return json(200, { ok: true });
    }
    return json(404, { error: 'Not found' });
  } catch (err) {
    return json(500, { error: String(err.message || err) });
  }
});

await findOpen();
server.listen(PORT, '127.0.0.1', () => {
  const link = `${CANVAS}/#bridge=${TOKEN}`;
  console.log(`Bridge: http://127.0.0.1:${PORT}${DRY ? '  (dry run: nothing is pushed, merged or deployed)' : ''}`);
  console.log(state.backup ? `An open pull request can be used as the backup: ${state.backup.url}` : 'No open pull request yet.');
  console.log(`Open the canvas with this address once, so the page gets the token:\n  ${link}`);
  if (process.argv.includes('--open')) spawn('open', [link], { stdio: 'ignore', detached: true }).unref();
});
