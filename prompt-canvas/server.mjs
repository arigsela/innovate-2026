// Prompt Canvas: type a prompt, watch the page build on the right while the model writes it.
// Type another prompt and the same page changes. No checks, no scores.
//
//   node server.mjs            then open http://127.0.0.1:4179
//
// Every prompt goes to one real Claude Code session, in one project folder outside this
// repo. A follow-up prompt continues that session (--resume), so the model remembers what
// was said. The presenter's own rules, skills, hooks and MCP servers are switched off, as
// in ../legacy/prompt-lab. The server listens on this computer only. It has no dependencies.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const PORT = Number(process.env.LAB_PORT || 4179);
// Only this computer can reach the server. A container sets LAB_HOST=0.0.0.0, and the
// port it publishes decides who can reach it. The server has no password.
const HOST = process.env.LAB_HOST || '127.0.0.1';
const MODEL = process.env.LAB_MODEL || 'claude-haiku-5-5';
const EFFORT = process.env.LAB_EFFORT || 'low';
const MAX_SECONDS = Number(process.env.LAB_MAX_SECONDS || 300);
// "Check": a stronger model reads the page's code and says which requirements it meets.
const CHECK_MODEL = process.env.LAB_CHECK_MODEL || 'claude-opus-5-5';
const CHECK_EFFORT = process.env.LAB_CHECK_EFFORT || 'medium';
// A project with a package.json is installed and built, by the AI and again by the lab.
// That downloads packages from the internet and runs their scripts. LAB_INSTALL=0 turns it off.
const INSTALL = process.env.LAB_INSTALL !== '0';
// A scenario turns the canvas into a walk through one existing app, step by step. It is a
// folder with a scenario.json: the app to start from (seed), where that app is running
// (appUrl), the steps, and its own rules file, prompts and requirement lists.
// ../arcade/lab is one. With no LAB_SCENARIO the canvas starts empty, as before.
const SCEN_DIR = process.env.LAB_SCENARIO ? path.resolve(process.env.LAB_SCENARIO) : null;
const SCEN = SCEN_DIR ? JSON.parse(fs.readFileSync(path.join(SCEN_DIR, 'scenario.json'), 'utf8')) : null;
const inScen = (name, fallback) => (SCEN_DIR && fs.existsSync(path.join(SCEN_DIR, name)) ? path.join(SCEN_DIR, name) : fallback);
const SEED = SCEN && SCEN.seed ? path.resolve(SCEN_DIR, SCEN.seed) : null;
if (SEED && !fs.existsSync(SEED)) throw new Error(`The scenario's seed folder is missing: ${SEED}`);
// The address of the running app, as the browser in the room reaches it.
const APP_URL = process.env.LAB_APP_URL || (SCEN && SCEN.appUrl) || '';
const NPM_NOTE = [
  'About commands in this project folder:',
  '- You can run only two commands: `npm install` (with or without package names) and `npm run build`.',
  '- Run each one alone. Do not join commands with `&&`, `;` or `|`, and do not put `cd` in front.',
  '- Every other command is refused, and nobody can approve it. Do not ask for an approval.',
  '- To use an npm package, write `package.json` yourself with the Write tool. Do not use `npm init`.',
  '- If the project has a `package.json`, `npm install` is run for you after you finish, then `npm run build` if there is a build script. The page shown is `dist/index.html` or `build/index.html` when one exists, else the web page you saved last.',
].join('\n');
// A scenario names its own commands, such as `node --test`, so the AI can run the tests.
const COMMANDS = !INSTALL ? [] : SCEN && Array.isArray(SCEN.commands) ? SCEN.commands.map(String) : ['npm install', 'npm run build'];
const COMMAND_NOTE = !COMMANDS.length ? '' : !(SCEN && Array.isArray(SCEN.commands)) ? NPM_NOTE : [
  'About commands in this project folder:',
  `- You can run only ${COMMANDS.length === 1 ? 'one command' : 'these commands'}: ${COMMANDS.map((c) => `\`${c}\``).join(', ')}.`,
  '- Run it alone. Do not join commands with `&&`, `;` or `|`, and do not put `cd` in front.',
  '- Every other command is refused, and nobody can approve it. Do not ask for an approval.',
].join('\n');
// Ready-made requirement lists for the Requirements box: one file each in requirements/.
// The first line, after "# ", is the name in the dropdown. The rest is one requirement per line.
const REQ_DIR = inScen('requirements', path.join(HERE, 'requirements'));
const PRESETS = fs.readdirSync(REQ_DIR).filter((f) => f.endsWith('.txt')).sort().map((f) => {
  const lines = fs.readFileSync(path.join(REQ_DIR, f), 'utf8').trim().split('\n');
  return { name: lines[0].replace(/^#\s*/, ''), text: lines.slice(1).join('\n').trim() };
});
// Ready-made prompts for the prompt box: one file each in prompts/. The first line, after
// "# ", is the name in the dropdown. A second line "@copy" marks text that is not a prompt:
// the page copies it, to paste somewhere else, such as into a box of the page the AI built.
// In a scenario the number a file name starts with is its step: 3b-bug-report.txt is in step 3.
const PROMPT_DIR = inScen('prompts', path.join(HERE, 'prompts'));
const PROMPTS = fs.readdirSync(PROMPT_DIR).filter((f) => f.endsWith('.txt')).sort().map((f) => {
  const lines = fs.readFileSync(path.join(PROMPT_DIR, f), 'utf8').trim().split('\n');
  const copy = (lines[1] || '').trim() === '@copy';
  return { name: lines[0].replace(/^#\s*/, ''), copy, text: lines.slice(copy ? 2 : 1).join('\n').trim(), step: SCEN ? Number(/^\d+/.exec(f)) || 0 : 0 };
});
// The harness is what the presenter can switch on beside the prompt: the team's rules file
// (harness.md, put in the project as CLAUDE.md), the two npm commands, and a note about them.
// With the harness off the AI gets the prompt and tools for files, and nothing else.
const HARNESS = fs.readFileSync(inScen(SCEN && SCEN.harness ? SCEN.harness : 'harness.md', path.join(HERE, 'harness.md')), 'utf8');
const CHECK_PROMPT = fs.readFileSync(path.join(HERE, 'check-prompt.md'), 'utf8');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

const home = os.homedir();
const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
const WORK = process.env.LAB_WORK || path.join(home, 'prompt-lab-runs', `${SCEN ? `${String(SCEN.id || 'scenario').replace(/[^\w-]/g, '')}-` : ''}canvas-${stamp}`);
fs.mkdirSync(WORK, { recursive: true });
// The clean session: none of the presenter's own instruction files reach the model.
const SETTINGS = path.join(WORK, 'clean-settings.json');
fs.writeFileSync(SETTINGS, JSON.stringify({ claudeMdExcludes: [path.join(home, '.claude', 'CLAUDE.md'), path.join(home, 'AGENTS.md'), path.join(home, 'CLAUDE.md')] }, null, 2));

// Run ▶ lets the presenter run a program the AI wrote, such as hello.py, and see what it
// prints. That is code nobody has read, so it never runs as the user of this server. It runs
// as LAB_RUN_USER, a second user that cannot read this user's home folder, where the Claude
// login is. Without LAB_RUN_USER there is no Run button. The container sets it; a laptop
// should not. The program can still reach the internet.
const RUN_USER = process.env.LAB_RUN_USER || '';
const RUN_SECONDS = Math.min(60, Math.max(1, Number(process.env.LAB_RUN_SECONDS || 10)));
const RUNNERS = { '.py': 'python3', '.sh': 'bash', '.js': 'node', '.mjs': 'node', '.cjs': 'node' };
const asRunner = (args) => spawnSync('sudo', ['-n', '-u', RUN_USER, '--', ...args], { encoding: 'utf8', timeout: 5000 });
let RUN_OFF = 'LAB_RUN_USER is not set.';
if (RUN_USER) {
  // The home folder is closed to every other user before anything is run.
  try { fs.chmodSync(home, 0o750); } catch (e) { /* checked below */ }
  const who = asRunner(['id', '-un']);
  if (RUN_USER === os.userInfo().username) RUN_OFF = 'LAB_RUN_USER is the user that runs the server.';
  else if (who.status !== 0 || who.stdout.trim() !== RUN_USER) RUN_OFF = `sudo cannot switch to the user ${RUN_USER}.`;
  else if (asRunner(['ls', home]).status === 0) RUN_OFF = `the user ${RUN_USER} can read ${home}.`;
  else RUN_OFF = '';
}
const RUN_TYPES = RUN_OFF ? [] : Object.keys(RUNNERS);
// Everything in a folder becomes readable and writable by the run user.
function openUp(dir) {
  fs.chmodSync(dir, 0o777);
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) openUp(f); else fs.chmodSync(f, 0o666 | (fs.statSync(f).mode & 0o111));
  }
}
// Runs one file of a project. The program gets a copy of the project in a temp folder, so
// what it writes or deletes does not change the canvas. It has RUN_SECONDS, no keyboard, and
// limits on how many processes it starts and how big a file it writes.
// The words typed in the arguments box, split as a command line splits them. Quotes keep
// spaces together. No shell reads them: each one reaches the program as it was typed.
function splitArgs(text) {
  const out = []; let cur = '', quote = '', any = false;
  for (const ch of text) {
    if (quote) { if (ch === quote) quote = ''; else cur += ch; }
    else if (ch === '"' || ch === "'") { quote = ch; any = true; }
    else if (/\s/.test(ch)) { if (cur || any) out.push(cur); cur = ''; any = false; }
    else cur += ch;
  }
  if (quote) return null;
  if (cur || any) out.push(cur);
  return out;
}
// Every file in a folder, links not followed. Links and folders are not in the list.
function plainFiles(dir, base = '') {
  let out = [];
  for (const e of fs.readdirSync(path.join(dir, base), { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) out = out.concat(plainFiles(dir, rel)); else if (e.isFile()) out.push(rel);
  }
  return out;
}
// The files a program made come back into the project, so they show as tabs. Only new files:
// a program cannot change a file the AI wrote. Links are never followed, because a link could
// point at a file of this server's user. Hidden files and package folders stay behind.
const KEEP_FILES = 40, KEEP_BYTES = 2_000_000;
function bringBack(copy, dir, before) {
  const made = []; let left = 0;
  let found = [];
  try { found = plainFiles(copy); } catch (e) { return { made, left }; }
  for (const rel of found.sort()) {
    if (before.has(rel) || rel.split('/').some((part) => part.startsWith('.') || part === 'node_modules' || part === '__pycache__')) continue;
    if (made.length >= KEEP_FILES) { left += 1; continue; }
    try {
      const fd = fs.openSync(path.join(copy, rel), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
      try {
        const st = fs.fstatSync(fd);
        if (!st.isFile() || st.size > KEEP_BYTES || fs.existsSync(path.join(dir, rel))) { left += 1; continue; }
        const data = fs.readFileSync(fd);
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        fs.writeFileSync(path.join(dir, rel), data, { flag: 'wx' });
        made.push(rel);
      } finally { fs.closeSync(fd); }
    } catch (e) { left += 1; }
  }
  return { made, left };
}
let running = false;
function runFile(dir, rel, args, keep) {
  return new Promise((resolve) => {
    running = true;
    const started = Date.now();
    const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'canvas-run-'));
    fs.cpSync(dir, copy, { recursive: true, verbatimSymlinks: true });
    openUp(copy);
    const before = new Set(plainFiles(copy));
    const script = 'cd "$1" && ulimit -u 128 -f 20480 && shift && exec timeout -k 1 "$@"';
    const child = spawn('sudo', ['-n', '-u', RUN_USER, '--', 'bash', '-c', script, 'run', copy, String(RUN_SECONDS), RUNNERS[path.extname(rel)], `./${rel}`, ...args],
      { cwd: copy, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', cut = false;
    const take = (d) => { if (cut) return; out += d; if (out.length > 20_000) { out = out.slice(0, 20_000); cut = true; } };
    child.stdout.on('data', take); child.stderr.on('data', take);
    let done = false;
    const finish = (code) => {
      if (done) return; done = true;
      // Anything the program left running is stopped first, so nothing changes the folder
      // while its new files are read. Then the copy is removed.
      asRunner(['bash', '-c', 'kill -9 -1']);
      const back = keep ? bringBack(copy, dir, before) : { made: [], left: 0 };
      asRunner(['rm', '-rf', '--', copy]);
      fs.rmSync(copy, { recursive: true, force: true });
      running = false;
      resolve({ out, cut, code, made: back.made, left: back.left, command: [RUNNERS[path.extname(rel)], rel, ...args.map((a) => (/^[\w./=:@+-]+$/.test(a) ? a : JSON.stringify(a)))].join(' '), timedOut: code === 124 || code === 137, limit: RUN_SECONDS, seconds: Math.round((Date.now() - started) / 100) / 10 });
    };
    child.on('error', (err) => { out += String(err.message || err); finish(-1); });
    child.on('close', (code) => finish(code === null ? -1 : code));
  });
}

// One canvas is one project folder and one conversation.
let canvas = null;
function newCanvas() {
  const k = canvas ? canvas.k + 1 : 1;
  const dir = path.join(WORK, `canvas-${k}`);
  fs.mkdirSync(path.join(dir, 'live'), { recursive: true });
  // A scenario starts from the app as it is today, not from an empty folder.
  if (SEED) fs.cpSync(SEED, path.join(dir, 'live'), { recursive: true, filter: (src) => !/^(\..*|node_modules)$/.test(path.basename(src)) || src === SEED });
  canvas = { k, dir, live: path.join(dir, 'live'), session: null, turns: [], child: null, check: null, checks: 0, page: null };
}
newCanvas();

const clients = new Set();
function send(event) {
  const line = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of clients) res.write(line);
}
function listFiles(dir, base = '') {
  let out = [];
  for (const e of fs.readdirSync(path.join(dir, base), { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'package-lock.json') continue;
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out = out.concat(listFiles(dir, rel)); else out.push(rel);
  }
  return out.sort();
}
// The page to show: the built one when the project has a build. Else the web page the AI saved
// last, so a new profile.html is shown and not the older index.html next to it. Else
// index.html, else any web page in the top folder.
const BUILT = ['dist/', 'build/'];
const isPage = (f) => /\.html?$/i.test(f) && !f.includes('/');
const pageOf = (files, last) => BUILT.map((d) => `${d}index.html`).find((f) => files.includes(f))
  || (last && isPage(last) && files.includes(last) ? last : null)
  || (files.includes('index.html') ? 'index.html' : null) || files.find(isPage) || null;
// Runs one npm command in the project and gives back whether it worked and its last lines.
function npm(dir, args, then) {
  const child = spawn('npm', args, { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { out += d; });
  const timer = setTimeout(() => { out += '\nStopped after 3 minutes.'; child.kill('SIGTERM'); }, 180_000);
  let ended = false;
  const end = (ok) => { if (ended) return; ended = true; clearTimeout(timer); then(ok, out.trim().split('\n').slice(-12).join('\n')); };
  child.on('error', (err) => { out += String(err.message); end(false); });
  child.on('close', (code) => end(code === 0));
}
// What the page shows for "What is in it?": the three things the harness adds.
const HARNESS_PARTS = { rules: HARNESS, commands: COMMANDS, note: COMMAND_NOTE };
// The lines a version changed, against the app it started from. Two unchanged lines stay
// around each change. This is what a pull request shows a reviewer.
function lineDiff(a, b) {
  const A = a.split('\n'), B = b.split('\n'), n = A.length, m = B.length;
  if (n * m > 4_000_000) return [{ t: '-', s: `(${n} lines)` }, { t: '+', s: `(${m} lines)` }];
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { out.push({ t: ' ', s: A[i] }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ t: '-', s: A[i++] });
    else out.push({ t: '+', s: B[j++] });
  }
  while (i < n) out.push({ t: '-', s: A[i++] });
  while (j < m) out.push({ t: '+', s: B[j++] });
  return out;
}
const projectFiles = (dir) => listFiles(dir).filter((f) => f !== 'CLAUDE.md');
function projectDiff(before, after) {
  const read = (dir, f) => { try { const t = fs.readFileSync(path.join(dir, f), 'utf8'); return t.includes('\u0000') ? '(not a text file)' : t; } catch { return null; } };
  const names = [...new Set([...projectFiles(before), ...projectFiles(after)])].sort();
  const diff = { added: 0, removed: 0, files: [] };
  for (const f of names) {
    const a = read(before, f), b = read(after, f);
    if (a === b) continue;
    const strip = (t) => t.replace(/\n$/, '').split('\n');
    const all = a === null ? strip(b).map((x) => ({ t: '+', s: x })) : b === null ? strip(a).map((x) => ({ t: '-', s: x })) : lineDiff(a.replace(/\n$/, ''), b.replace(/\n$/, ''));
    const added = all.filter((l) => l.t === '+').length, removed = all.filter((l) => l.t === '-').length;
    const keep = all.map((l, k) => l.t !== ' ' || all.slice(Math.max(0, k - 2), k + 3).some((x) => x.t !== ' '));
    const lines = [];
    all.forEach((l, k) => { if (keep[k]) lines.push({ t: l.t, s: l.s.slice(0, 240) }); else if (keep[k - 1]) lines.push({ t: '…', s: '' }); });
    diff.files.push({ file: f, status: a === null ? 'new' : b === null ? 'deleted' : 'changed', added, removed, lines: lines.slice(0, 400), more: Math.max(0, lines.length - 400) });
    diff.added += added; diff.removed += removed;
  }
  return diff;
}
// The bridge runs on the presenter's computer, outside the container. The page calls it for
// the Pull request tab. This server never does: it has no token for it.
const SHIP_URL = (process.env.LAB_SHIP_URL || (SCEN && SCEN.shipUrl) || '').replace(/\/$/, '');
const SCENARIO = !SCEN ? null : { title: String(SCEN.title || 'Prompt Canvas'), appUrl: APP_URL, shipUrl: SHIP_URL, appName: String(SCEN.appName || 'Live app'), seeded: Boolean(SEED),
  steps: (Array.isArray(SCEN.steps) ? SCEN.steps : []).map((x, i) => ({ n: Number(x.n) || i + 1, name: String(x.name || ''), about: String(x.about || ''), part: String(x.part || '') })) };
const publicTurn = (t) => ({ build: t.build, n: t.n, prompt: t.prompt, say: t.say, steps: t.steps, status: t.status, seconds: t.seconds, startedAt: t.startedAt, cost: t.cost, tokens: t.tokens, error: t.error, files: t.files, page: t.page, harness: t.harness, changed: Boolean(t.changed) });
const state = () => ({ scenario: SCENARIO, k: canvas.k, check: canvas.check, checkModel: CHECK_MODEL, presets: PRESETS, prompts: PROMPTS, harness: HARNESS_PARTS, run: RUN_TYPES, busy: Boolean(canvas.child || canvas.building), turns: canvas.turns.map(publicTurn), files: listFiles(canvas.live), page: pageOf(listFiles(canvas.live), canvas.page) });

// Reads the text of one string field out of JSON that is still being written.
function partialField(buf, key) {
  const m = new RegExp(`"${key}"\\s*:\\s*"`).exec(buf);
  if (!m) return null;
  let out = '';
  for (let k = m.index + m[0].length; k < buf.length; k++) {
    const c = buf[k];
    if (c === '"') break;
    if (c !== '\\') { out += c; continue; }
    const n = buf[k + 1];
    if (n === undefined) break;
    if (n === 'u') {
      const hex = buf.slice(k + 2, k + 6);
      if (hex.length < 4) break;
      out += String.fromCharCode(parseInt(hex, 16));
      k += 5;
    } else {
      out += { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' }[n] ?? n;
      k++;
    }
  }
  return out;
}

function startTurn(prompt, harness) {
  const c = canvas;
  const n = c.turns.length + 1;
  const turn = { n, prompt, say: '', steps: [], status: 'running', startedAt: Date.now(), seconds: 0, cost: null, tokens: 0, error: '', files: [], page: null, build: null, harness: Boolean(harness) };
  c.turns.push(turn);
  fs.writeFileSync(path.join(c.dir, `turn-${n}.prompt.md`), prompt + '\n');

  const args = ['--setting-sources', 'project', '--strict-mcp-config', '--settings', SETTINGS, '--model', MODEL, '--effort', EFFORT,
    '--permission-mode', 'acceptEdits', '--output-format', 'stream-json', '--verbose', '--include-partial-messages'];
  // Harness on: the rules file is in the project as CLAUDE.md, where Claude Code reads it by
  // itself. Harness off: it is taken away again, unless the AI changed it into its own file.
  const rules = path.join(c.live, 'CLAUDE.md');
  if (harness) fs.writeFileSync(rules, HARNESS);
  else if (fs.existsSync(rules) && fs.readFileSync(rules, 'utf8') === HARNESS) fs.unlinkSync(rules);
  // The AI always gets tools for files. With the harness on (and installs on) it may also run
  // two commands, npm install and npm run build, and it is told so: nobody in the room can
  // approve anything else. Without that note it chains commands, is refused, and gives up on npm.
  // With the harness off it has no command line at all, so it does not ask for an approval.
  if (harness && COMMANDS.length) args.push('--tools', 'Read,Write,Edit,Glob,Grep,Bash', '--allowedTools', ...COMMANDS.flatMap((cmd) => [`Bash(${cmd})`, `Bash(${cmd}:*)`]),
    '--append-system-prompt', COMMAND_NOTE);
  else args.push('--tools', 'Read,Write,Edit,Glob,Grep');
  // A follow-up continues the same conversation: the model sees every earlier prompt and answer.
  if (c.session) args.push('--resume', c.session);
  args.push('-p', prompt);
  const child = spawn('claude', args, { cwd: c.live, env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  c.child = child;
  send({ type: 'turn', k: c.k, turn: publicTurn(turn) });

  // Steps go on a projector, so folder names are shortened.
  const step = (raw) => { const text = raw.split(c.live).join('.').split(home).join('~'); turn.steps.push(text); send({ type: 'step', k: c.k, n, text }); };
  const calls = new Map(); // tool call id -> which tool, and which file
  const blocks = new Map(); // content block index -> what is being written
  let buffer = '', stderr = '';
  child.stderr.on('data', (d) => { stderr += d; });
  child.stdout.on('data', (data) => {
    buffer += data;
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl);
      buffer = buffer.slice(nl + 1);
      let e;
      try { e = JSON.parse(line); } catch { continue; }
      if (e.session_id && c.session !== e.session_id) c.session = e.session_id;
      if (e.type === 'stream_event') handleStream(e.event);
      else if (e.type === 'user') {
        // Claude Code ran the tool the model asked for. If it changed a file, the canvas reloads.
        const results = (e.message && Array.isArray(e.message.content) ? e.message.content : []).filter((x) => x.type === 'tool_result');
        for (const r of results) {
          const call = calls.get(r.tool_use_id) || { name: '', file: '' };
          if (r.is_error) { step(call.name === 'Bash' ? 'A command was refused or failed' : `${call.name || 'A tool'} did not work${call.file ? ` on ${call.file}` : ''}`); continue; }
          if (call.name === 'Write' || call.name === 'Edit') {
            turn.changed = true;
            if (isPage(call.file)) c.page = call.file;
            const files = listFiles(c.live);
            send({ type: 'files', k: c.k, n, file: call.file, files, page: pageOf(files, c.page) });
          }
        }
      } else if (e.type === 'result') {
        if (typeof e.total_cost_usd === 'number') turn.cost = e.total_cost_usd;
        if (e.usage && typeof e.usage.output_tokens === 'number') turn.tokens = e.usage.output_tokens;
        if (e.is_error) turn.error = String(e.result || 'The session ended with an error.').slice(0, 400);
      }
    }
  });

  function handleStream(ev) {
    if (ev.type === 'message_start') blocks.clear();
    if (ev.type === 'content_block_start') {
      const b = ev.content_block;
      blocks.set(ev.index, { type: b.type, name: b.name, id: b.id, json: '', sent: 0, file: '' });
      if (b.type === 'tool_use') calls.set(b.id, { name: b.name, file: '' });
      if (b.type === 'text' && turn.say) { turn.say += '\n\n'; send({ type: 'say', k: c.k, n, text: '\n\n' }); }
    }
    if (ev.type !== 'content_block_delta') return;
    const b = blocks.get(ev.index);
    if (!b) return;
    if (ev.delta.type === 'text_delta') { turn.say += ev.delta.text; send({ type: 'say', k: c.k, n, text: ev.delta.text }); }
    if (ev.delta.type !== 'input_json_delta') return;
    b.json += ev.delta.partial_json;
    if (!b.file) {
      // The file name counts once its closing quote has arrived.
      const m = /"file_path"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(b.json);
      if (!m) return;
      try { b.file = path.relative(c.live, path.resolve(c.live, JSON.parse(`"${m[1]}"`))) || '?'; } catch { return; }
      calls.get(b.id).file = b.file;
      const verb = { Write: 'Writing', Edit: 'Changing', Read: 'Reading' }[b.name];
      if (verb) step(`${verb} ${b.file}`);
      if (b.name === 'Write' || b.name === 'Edit') send({ type: 'codefile', k: c.k, n, file: b.file, tool: b.name });
    }
    // The text of the file as the model types it: the whole file for Write, the new lines for Edit.
    const key = b.name === 'Write' ? 'content' : b.name === 'Edit' ? 'new_string' : null;
    if (!key) return;
    const content = partialField(b.json, key);
    if (content !== null && content.length > b.sent) {
      send({ type: 'code', k: c.k, n, file: b.file, tool: b.name, text: content.slice(b.sent) });
      b.sent = content.length;
    }
  }

  const timer = setTimeout(() => { turn.error = `Stopped after ${MAX_SECONDS} seconds.`; child.kill('SIGTERM'); }, MAX_SECONDS * 1000);
  child.on('error', (err) => { turn.error = `Could not start claude: ${err.message}`; });
  child.on('close', (code) => {
    clearTimeout(timer);
    c.child = null;
    turn.seconds = Math.round((Date.now() - turn.startedAt) / 1000);
    if (turn.status === 'stopped') turn.error = 'Stopped.';
    else if (code !== 0 && !turn.error) turn.error = (stderr.trim().split('\n').pop() || `claude ended with code ${code}`).slice(0, 400);
    if (turn.status !== 'stopped') turn.status = turn.error ? 'failed' : 'done';
    fs.writeFileSync(path.join(c.dir, `turn-${n}.answer.md`), turn.say + '\n');
    const finish = () => {
      c.building = false;
      turn.seconds = Math.round((Date.now() - turn.startedAt) / 1000);
      // Keep the page as it was after this prompt, so the room can step back through it.
      turn.files = listFiles(c.live);
      turn.page = pageOf(turn.files, c.page);
      fs.cpSync(c.live, path.join(c.dir, `after-${n}`), { recursive: true, filter: (src) => path.basename(src) !== 'node_modules' });
      send({ type: 'done', k: c.k, turn: publicTurn(turn) });
    };
    // The lab installs and builds the project itself. It does not take the AI's word for it.
    let pkg = null;
    try { pkg = JSON.parse(fs.readFileSync(path.join(c.live, 'package.json'), 'utf8')); } catch { pkg = null; }
    if (!INSTALL || !pkg || turn.status === 'stopped') return finish();
    c.building = true;
    step('The lab runs npm install');
    npm(c.live, ['install', '--no-audit', '--no-fund'], (ok, tail) => {
      if (!ok) { turn.build = { ok: false, what: 'npm install', tail }; return finish(); }
      if (!pkg.scripts || !pkg.scripts.build) { turn.build = { ok: true, what: 'npm install', tail: '' }; return finish(); }
      step('The lab runs npm run build');
      npm(c.live, ['run', 'build'], (ok2, tail2) => { turn.build = { ok: ok2, what: 'npm run build', tail: ok2 ? '' : tail2 }; finish(); });
    });
  });
}

// The requirements check. The stronger model gets the files of the page on screen and the
// list of requirements. It reads the code. It does not open the page, so its answer is an
// opinion and not a test.
function startCheck(list, view) {
  const c = canvas;
  const dir = view === 'live' ? c.live : path.join(c.dir, `after-${view}`);
  let files = '';
  // The built copy is left out: the checker reads what the AI wrote.
  // Every text file is sent, whatever its name: a file such as public/_headers has no ending.
  // A file that is left out is named, so the checker does not report it as missing.
  const source = listFiles(dir).filter((x) => x !== 'CLAUDE.md' && !BUILT.some((d) => x.startsWith(d)));
  const left = [];
  for (const f of source) {
    if (/\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|mp[34]|webm|wav|pdf|zip|gz|map)$/i.test(f) || files.length > 120_000) { left.push(f); continue; }
    let text = '';
    try { text = fs.readFileSync(path.join(dir, f), 'utf8').slice(0, 100_000); } catch { left.push(f); continue; }
    if (text.includes('\u0000')) { left.push(f); continue; }
    files += `\n===== ${f} =====\n${text.split('\n').map((l, i) => `${i + 1}\t${l}`).join('\n')}\n`;
  }
  const n = ++c.checks;
  const check = { n, view, status: 'running', startedAt: Date.now(), seconds: 0, cost: null, error: '', model: CHECK_MODEL, items: list.map((text, i) => ({ n: i + 1, text, verdict: '', title: '', points: [] })) };
  c.check = check;
  send({ type: 'check', k: c.k, check });
  // The lock file is too long to send, but "is there one" is a fair thing to ask about.
  const lock = fs.existsSync(path.join(dir, 'package-lock.json')) ? 'There is a package-lock.json in the project. It is not shown because it is long.' : 'There is no package-lock.json in the project.';
  const unseen = left.length ? `\nThese files are in the project but are not shown: ${left.join(', ')}.` : '';
  const prompt = `${CHECK_PROMPT}\n\n## The requirements\n\n${list.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n## The files of the project (each line starts with its number)\n\n${lock}${unseen}\n${files}`;
  const work = path.join(c.dir, `check-${n}`);
  fs.mkdirSync(work, { recursive: true });
  fs.writeFileSync(path.join(work, 'prompt.md'), prompt);
  const args = ['--setting-sources', 'project', '--strict-mcp-config', '--settings', SETTINGS, '--model', CHECK_MODEL, '--effort', CHECK_EFFORT, '--output-format', 'json', '-p', prompt];
  const child = spawn('claude', args, { cwd: work, env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' }, stdio: ['ignore', 'pipe', 'ignore'] });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  const timer = setTimeout(() => { check.error = 'The check took longer than 3 minutes and was stopped.'; child.kill('SIGTERM'); }, 180_000);
  const finish = () => {
    if (check.status !== 'running') return;
    clearTimeout(timer);
    check.seconds = Math.round((Date.now() - check.startedAt) / 1000);
    let text = '';
    try { const all = JSON.parse(out); text = String(all.result || ''); if (typeof all.total_cost_usd === 'number') check.cost = all.total_cost_usd; } catch { text = ''; }
    fs.writeFileSync(path.join(work, 'answer.md'), text + '\n');
    let verdicts = null;
    const m = /\[[\s\S]*\]/.exec(text);
    try { verdicts = m ? JSON.parse(m[0]) : null; } catch { verdicts = null; }
    if (Array.isArray(verdicts)) {
      for (const item of check.items) {
        const v = verdicts.find((x) => x && Number(x.n) === item.n);
        const verdict = v ? String(v.verdict || '').toLowerCase().trim() : '';
        item.verdict = ['met', 'not met', 'cannot tell'].includes(verdict) ? verdict : 'cannot tell';
        item.title = v ? String(v.title || '').slice(0, 80) : '';
        item.points = (v && Array.isArray(v.points) ? v.points : []).filter((x) => x && x.text).slice(0, 6)
          .map((x) => ({ ok: x.ok === true, text: String(x.text).slice(0, 200) }));
        // An answer in the older form, or none: one point, so the page always has something to show.
        if (!item.points.length) item.points = [{ ok: false, text: v ? String(v.why || 'The checker gave no reason.').slice(0, 300) : 'The checker gave no answer for this one.' }];
      }
    } else if (!check.error) check.error = 'The checker did not answer in the form the lab can read. Try again.';
    check.status = check.error ? 'failed' : 'done';
    send({ type: 'check', k: c.k, check });
  };
  child.on('error', () => { check.error = 'Could not start claude.'; finish(); });
  child.on('close', finish);
}

function sendFile(res, base, rel) {
  const file = path.resolve(base, rel);
  if (file !== base && !file.startsWith(base + path.sep)) { res.writeHead(403).end('Not allowed'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  });
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 50_000) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); } });
  });
}
const json = (res, status, value) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = decodeURIComponent(url.pathname);
  try {
    if (req.method === 'GET' && p === '/') return sendFile(res, path.join(HERE, 'public'), 'index.html');
    if (req.method === 'GET' && p.startsWith('/fonts/')) return sendFile(res, path.join(REPO, 'assets', 'fonts'), p.slice(7));
    if (req.method === 'GET' && p === '/api/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write(`data: ${JSON.stringify({ type: 'hello', started: stamp, model: MODEL, effort: EFFORT, work: WORK.replace(home, '~'), ...state() })}\n\n`);
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }
    // /c/<canvas>/live/<file> is the page now. /c/<canvas>/<n>/<file> is the page after prompt n.
    const m = /^\/c\/(\d+)\/(live|\d+)\/(.*)$/.exec(p);
    if (req.method === 'GET' && m) {
      const dir = path.join(WORK, `canvas-${Number(m[1])}`, m[2] === 'live' ? 'live' : `after-${Number(m[2])}`);
      return sendFile(res, dir, m[3] || 'index.html');
    }
    if (req.method === 'POST' && p === '/api/prompt') {
      const body = await readBody(req);
      const prompt = String(body.prompt || '').trim();
      if (!prompt) return json(res, 400, { error: 'Type a prompt first.' });
      if (canvas.child || canvas.building) return json(res, 409, { error: 'The AI is still working. Wait, or press Stop.' });
      startTurn(prompt, body.harness === true);
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && p === '/api/check') {
      const body = await readBody(req);
      // One requirement per line. A leading "-", "*" or "1." is dropped.
      const list = String(body.requirements || '').split('\n').map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);
      const view = body.view === 'live' || body.view === undefined ? 'live' : Number(body.view);
      if (!list.length) return json(res, 400, { error: 'Type at least one requirement, one per line.' });
      if (list.length > 12) return json(res, 400, { error: 'At most 12 requirements in one check.' });
      if (canvas.check && canvas.check.status === 'running') return json(res, 409, { error: 'A check is already running.' });
      if ((canvas.child || canvas.building) && view === 'live') return json(res, 409, { error: 'The AI is still working. Wait for it to finish.' });
      const dir = view === 'live' ? canvas.live : path.join(canvas.dir, `after-${view}`);
      // Any project can be checked: a web page, or a program such as report_card.py.
      if (!fs.existsSync(dir) || !listFiles(dir).some((f) => f !== 'CLAUDE.md')) return json(res, 400, { error: 'There is nothing to check yet. Ask the AI to build something first.' });
      startCheck(list, view);
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && p === '/api/run') {
      const body = await readBody(req);
      if (RUN_OFF) return json(res, 400, { error: 'Running programs is off on this computer.' });
      if (running) return json(res, 409, { error: 'A program is already running.' });
      const view = body.view === 'live' || body.view === undefined ? 'live' : Number(body.view);
      if ((canvas.child || canvas.building) && view === 'live') return json(res, 409, { error: 'The AI is still working. Wait for it to finish.' });
      const dir = view === 'live' ? canvas.live : path.join(canvas.dir, `after-${view}`);
      const rel = String(body.file || '');
      if (!fs.existsSync(dir) || !listFiles(dir).includes(rel)) return json(res, 400, { error: 'That file is not in the project.' });
      if (!RUNNERS[path.extname(rel)]) return json(res, 400, { error: 'The lab cannot run this kind of file.' });
      const text = String(body.args || '');
      const args = text.length > 500 ? null : splitArgs(text);
      if (!args) return json(res, 400, { error: text.length > 500 ? 'The arguments are too long.' : 'A quote in the arguments is not closed.' });
      if (args.length > 30) return json(res, 400, { error: 'At most 30 arguments.' });
      // New files are kept only for the project as it is now, not for an older version.
      const result = await runFile(dir, rel, args, view === 'live');
      if (result.made.length && view === 'live') { const files = listFiles(canvas.live); send({ type: 'files', k: canvas.k, files, page: pageOf(files, canvas.page) }); }
      return json(res, 200, result);
    }
    // The lines the version on screen changed in the app it started from.
    if (req.method === 'GET' && p === '/api/changes' && SEED) {
      const v = url.searchParams.get('view') || 'live';
      const dir = v === 'live' ? canvas.live : path.join(canvas.dir, `after-${Number(v)}`);
      if (!fs.existsSync(dir)) return json(res, 404, { error: 'There is no such version.' });
      return json(res, 200, projectDiff(SEED, dir));
    }
    // The project as it is now, as text, for the script that opens the pull request. A file
    // that the app had and the AI deleted is listed in "deleted".
    if (req.method === 'GET' && p === '/api/project' && SEED) {
      if (canvas.child || canvas.building) return json(res, 409, { error: 'The AI is still working. Wait for it to finish.' });
      // Was the harness on for every prompt that changed a file? The pull request says so.
      const changing = canvas.turns.filter((t) => t.changed);
      const out = { files: {}, deleted: projectFiles(SEED).filter((f) => !fs.existsSync(path.join(canvas.live, f))), skipped: [],
        harness: { on: changing.filter((t) => t.harness).length, off: changing.filter((t) => !t.harness).length } };
      for (const f of projectFiles(canvas.live)) {
        const text = fs.readFileSync(path.join(canvas.live, f), 'utf8');
        if (text.includes('\u0000') || text.length > 500_000) out.skipped.push(f); else out.files[f] = text;
      }
      return json(res, 200, out);
    }
    if (req.method === 'POST' && p === '/api/stop') {
      const turn = canvas.turns[canvas.turns.length - 1];
      if (canvas.child && turn) { turn.status = 'stopped'; canvas.child.kill('SIGTERM'); }
      return json(res, 200, { ok: true });
    }
    // A new canvas: an empty folder and a new conversation. The old one stays on disk.
    if (req.method === 'POST' && p === '/api/new') {
      if (canvas.child || canvas.building) return json(res, 409, { error: 'The AI is still working. Press Stop first.' });
      newCanvas();
      send({ type: 'hello', started: stamp, model: MODEL, effort: EFFORT, work: WORK.replace(home, '~'), ...state() });
      return json(res, 200, { ok: true });
    }
    // A built page asks for its files from the top, like /assets/app.js. Find them in the
    // project the request came from: its built folder first, then the project itself.
    if (req.method === 'GET') {
      const from = /\/c\/(\d+)\/(live|\d+)\//.exec(req.headers.referer || '');
      const base = from ? path.join(WORK, `canvas-${Number(from[1])}`, from[2] === 'live' ? 'live' : `after-${Number(from[2])}`) : canvas.live;
      for (const d of [...BUILT, '']) {
        const file = path.resolve(base, d, `.${p}`);
        if (file.startsWith(base + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) return sendFile(res, base, path.join(d, `.${p}`));
      }
    }
    res.writeHead(404).end('Not found');
  } catch (err) {
    json(res, 500, { error: String(err.message || err) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Prompt Canvas: http://${HOST}:${PORT}`);
  if (SCEN) console.log(`Scenario "${SCEN.title}": starts from ${SEED || 'an empty folder'}${APP_URL ? `, the app runs at ${APP_URL}` : ''}`);
  console.log(`Model ${MODEL}, effort ${EFFORT}. The pages are saved in ${WORK}`);
  console.log(RUN_OFF ? `Run ▶ is off: ${RUN_OFF}` : `Run ▶ is on: programs run as the user ${RUN_USER}, for at most ${RUN_SECONDS} seconds.`);
  console.log(INSTALL ? 'npm install and npm run build are on: a project with a package.json downloads and runs packages. LAB_INSTALL=0 turns that off.' : 'npm install and npm run build are off.');
  if (SCEN) console.log(COMMANDS.length ? `With the harness on, the AI may run: ${COMMANDS.join(', ')}` : 'The AI has no command line.');
});
