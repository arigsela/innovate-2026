// Prompt Lab: type a request, watch a real Claude Code session build the page, compare versions.
//
//   node server.mjs            then open http://127.0.0.1:4173
//
// Each run starts `claude` in a new empty folder outside this repo, with the presenter's own
// rules, skills, hooks and MCP servers switched off (the CLEAN_CLAUDE command from
// docs/instructions.md). The server listens on this computer only. It has no dependencies.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
// The fonts are in assets/fonts at the top of the repo: beside this folder in the container,
// and one folder further up on a laptop, where the labs are in legacy/.
const FONTS = [path.join(REPO, 'assets', 'fonts'), path.join(REPO, '..', 'assets', 'fonts')].find((d) => fs.existsSync(d)) || path.join(REPO, 'assets', 'fonts');
// A scenario is a folder with a scenario.json: the request, the rules file and the checks.
// This folder is the House Cup scoreboard. ../prompt-lab-invoice is another.
const SCEN_DIR = path.resolve(process.env.LAB_SCENARIO || HERE);
const SCEN = JSON.parse(fs.readFileSync(path.join(SCEN_DIR, 'scenario.json'), 'utf8'));
const inScenario = (p) => path.resolve(SCEN_DIR, p);
const PORT = Number(process.env.LAB_PORT || SCEN.port || 4173);
// Who can reach the server. The default is this computer only. A container sets 0.0.0.0.
const HOST = process.env.LAB_HOST || '127.0.0.1';
// LAB_WATCH=0: there is no screen to open a Chrome window on, so "Watch checks" is hidden.
const CAN_WATCH = process.env.LAB_WATCH !== '0';
const MODEL = process.env.LAB_MODEL || 'claude-haiku-5-5';
const EFFORT = process.env.LAB_EFFORT || 'low';
const MAX_SECONDS = Number(process.env.LAB_MAX_SECONDS || 300);
const MAX_RUNNING = 4;
const RULES_FILE = SCEN.rulesFile ? inScenario(SCEN.rulesFile) : null;
const REQUEST_FILE = SCEN.requestFile ? inScenario(SCEN.requestFile) : null;
// A scenario can start every run from a project that already exists (a seed), not from an
// empty folder. It can also name a command that builds the project, such as "node build.js".
const SEED = SCEN.seed ? inScenario(SCEN.seed) : null;
// A scenario can offer a skill: a folder with a SKILL.md. When the switch is on, the lab puts
// it in the run's folder as .claude/skills/<name>, where Claude Code finds it.
const SKILL = SCEN.skill ? inScenario(SCEN.skill) : null;
// A scenario where the result is an explanation, not a changed project, names the page the
// explanation may be written to. Without that page the lab shows the chat answer.
const ANSWER_PAGE = SCEN.answerPage || null;
const BUILD = Array.isArray(SCEN.build) && SCEN.build.length ? SCEN.build : null;
const IGNORE = new Set(['CLAUDE.md', 'node_modules', 'screenshots', ...(SCEN.ignore || [])]);
const TESTS = inScenario(SCEN.checks);
const MAP_PROMPT = SCEN.mapPrompt ? fs.readFileSync(inScenario(SCEN.mapPrompt), 'utf8') : '';
const CHECK_LIST = SCEN.checksList ? JSON.parse(fs.readFileSync(inScenario(SCEN.checksList), 'utf8')) : [];
// A guide: what is wrong with the seed project, for the class to open one item at a time.
const GUIDE = SCEN.guide ? JSON.parse(fs.readFileSync(inScenario(SCEN.guide), 'utf8')) : null;
const TESTER_PROMPT = fs.readFileSync(path.join(HERE, 'tester-prompt.md'), 'utf8');
// The browser tool a testing session may use: Playwright's MCP server, at a fixed version,
// with its own empty Chrome profile.
const BROWSER_TOOL = ['-y', '@playwright/mcp@0.0.86', '--browser', 'chrome', '--isolated'];

// Runs live under the home folder, not a temp folder: Claude Code does not load a CLAUDE.md
// from a temp folder, and not in this repo, which has its own CLAUDE.md and git history.
const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
const WORK = process.env.LAB_WORK || path.join(os.homedir(), 'prompt-lab-runs', `${SCEN.id}-${stamp}`);
fs.mkdirSync(WORK, { recursive: true });
const SETTINGS = path.join(WORK, 'clean-settings.json');
const home = os.homedir();
const BROWSER_MCP = path.join(WORK, 'browser-mcp.json');
fs.writeFileSync(BROWSER_MCP, JSON.stringify({ mcpServers: { browser: { command: 'npx', args: BROWSER_TOOL } } }, null, 2));
fs.writeFileSync(SETTINGS, JSON.stringify({ claudeMdExcludes: [path.join(home, '.claude', 'CLAUDE.md'), path.join(home, 'AGENTS.md'), path.join(home, 'CLAUDE.md')] }, null, 2));

// Files of a project, as paths from its top folder. Hidden files, test results and the
// files a build writes are left out.
function listFiles(dir, base = '') {
  let out = [];
  for (const e of fs.readdirSync(path.join(dir, base), { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.name.startsWith('.') || e.name.startsWith('test-results') || IGNORE.has(e.name) || IGNORE.has(rel)) continue;
    if (e.isDirectory()) out = out.concat(listFiles(dir, rel)); else out.push(rel);
  }
  return out.sort();
}
function copyProject(from, to) {
  for (const f of listFiles(from)) { fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(path.join(from, f), path.join(to, f)); }
}
// Runs the scenario's build command in a project folder and reports what it printed.
function runBuild(dir, then) {
  if (!BUILD) return then(null);
  const child = spawn(BUILD[0], BUILD.slice(1), { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  const add = (d) => { if (out.length < 20_000) out += d; };
  child.stdout.on('data', add); child.stderr.on('data', add);
  const timer = setTimeout(() => { out += '\n(stopped after 15 seconds)'; child.kill('SIGKILL'); }, 15_000);
  let ended = false;
  const end = (code) => {
    if (ended) return; ended = true; clearTimeout(timer);
    const real = fs.realpathSync(dir);
    const text = out.split(real).join('.').split(dir).join('.').split(home).join('~').trim().split('\n').filter((l) => !/^\s+at .*node:internal/.test(l) && !/^Node\.js v/.test(l)).slice(0, 30).join('\n');
    then({ command: BUILD.join(' '), ok: code === 0, out: text });
  };
  child.on('error', () => end(1));
  child.on('close', end);
}
// Which lines differ between two texts: the longest run of lines they share is kept.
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
// What a run changed, compared with the project it started from.
function projectDiff(before, after) {
  const read = (dir, f) => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch { return null; } };
  const names = [...new Set([...listFiles(before), ...listFiles(after)])].sort();
  const diff = { added: 0, removed: 0, files: [] };
  for (const f of names) {
    const a = read(before, f), b = read(after, f);
    if (a === b) continue;
    const strip = (t) => t.replace(/\n$/, '').split('\n');
    const all = a === null ? strip(b).map((x) => ({ t: '+', s: x })) : b === null ? strip(a).map((x) => ({ t: '-', s: x })) : lineDiff(a.replace(/\n$/, ''), b.replace(/\n$/, ''));
    const added = all.filter((l) => l.t === '+').length, removed = all.filter((l) => l.t === '-').length;
    // Keep the changed lines and two unchanged lines around them.
    const keep = all.map((l, k) => l.t !== ' ' || all.slice(Math.max(0, k - 2), k + 3).some((x) => x.t !== ' '));
    const lines = [];
    all.forEach((l, k) => { if (keep[k]) lines.push({ t: l.t, s: l.s.slice(0, 200) }); else if (keep[k - 1]) lines.push({ t: '…', s: '' }); });
    diff.files.push({ file: f, status: a === null ? 'new' : b === null ? 'deleted' : 'changed', added, removed, lines: lines.slice(0, 160), more: Math.max(0, lines.length - 160) });
    diff.added += added; diff.removed += removed;
  }
  return diff;
}

// The chat answer as a simple web page, for a run that wrote no page of its own. It knows
// headings, lists, tables, code blocks, bold and code marks.
function mdHtml(text) {
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const inline = (t) => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
  const out = []; let list = '', table = false, code = false, para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const close = () => { flush(); if (list) { out.push(`</${list}>`); list = ''; } if (table) { out.push('</table>'); table = false; } };
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) { if (code) out.push('</pre>'); else { close(); out.push('<pre>'); } code = !code; continue; }
    if (code) { out.push(esc(line)); continue; }
    let m;
    if ((m = /^(#{1,6})\s+(.*)$/.exec(line))) { close(); const h = Math.min(m[1].length + 1, 4); out.push(`<h${h}>${inline(m[2])}</h${h}>`); }
    else if (/^\s*\|.*\|\s*$/.test(line)) {
      flush(); if (list) { out.push(`</${list}>`); list = ''; }
      if (/^[\s|:-]+$/.test(line)) continue;
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
      const tag = table ? 'td' : 'th';
      if (!table) { out.push('<table>'); table = true; }
      out.push(`<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`);
    }
    else if ((m = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/.exec(line))) {
      flush(); if (table) { out.push('</table>'); table = false; }
      const kind = /\d/.test(m[2]) ? 'ol' : 'ul';
      if (!list) { list = kind; out.push(`<${kind}>`); }
      out.push(`<li${m[1].length >= 2 ? ' class="in"' : ''}>${inline(m[3])}</li>`);
    }
    else if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) { close(); out.push('<hr>'); }
    else if (!line.trim()) close();
    else { if (table) { out.push('</table>'); table = false; } if (list && /^\s{2,}/.test(line)) out.push(`<li class="in" style="list-style:none">${inline(line.trim())}</li>`); else { if (list) { out.push(`</${list}>`); list = ''; } para.push(line.trim()); } }
  }
  if (code) out.push('</pre>');
  close();
  return out.join('\n');
}
function answerHtml(text) {
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>The AI's answer</title><style>
body { margin: 0; padding: 46px 30px 26px; font: 18px/1.5 Arial, Helvetica, sans-serif; background: #F6F7FB; color: #1B2333; }
.note { font-size: 14px; color: #6A7693; border-bottom: 1px solid #D9DFEC; padding-bottom: 8px; margin-bottom: 14px; }
h2, h3, h4 { margin: 22px 0 6px; } code { font: 15px 'Courier New', monospace; background: #E4E9F5; padding: 1px 5px; border-radius: 5px; }
pre { background: #1B2333; color: #E8ECF6; padding: 12px 14px; border-radius: 10px; overflow-x: auto; font: 14px/1.4 'Courier New', monospace; }
table { border-collapse: collapse; background: #fff; } th, td { text-align: left; padding: 7px 11px; border: 1px solid #D9DFEC; vertical-align: top; } th { background: #E4E9F5; }
li { margin: 3px 0; } li.in { margin-left: 26px; }
</style></head><body>
<div class="note">The AI answered in the chat and wrote no page. The lab put its words on this page, unchanged.</div>
${mdHtml(text)}
</body></html>\n`;
}

// The seed project as it is given, built once, so the lab can show "before".
let seedInfo = null;
const SEED_COPY = path.join(WORK, 'seed');
if (SEED) {
  copyProject(SEED, SEED_COPY);
  seedInfo = { page: null, build: null, files: listFiles(SEED_COPY) };
  runBuild(SEED_COPY, (build) => {
    seedInfo.build = build;
    const files = fs.readdirSync(SEED_COPY);
    seedInfo.page = files.includes('index.html') ? 'index.html' : files.find((f) => f.endsWith('.html')) || null;
  });
}

const runs = []; // one entry per version
// "Reset" starts a new round: no versions, and a new folder for the next ones. The first
// round saves in WORK itself, the next ones in WORK/round-2, WORK/round-3, …
let round = 1;
let started = stamp;
let BASE = WORK;
const clients = new Set(); // open event streams

function send(event) {
  const line = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of clients) res.write(line);
}
const publicRun = (r) => ({ from: r.from, build: r.build, diff: r.diff, n: r.n, prompt: r.prompt, rules: r.rules, status: r.status, seconds: r.seconds, startedAt: r.startedAt, page: r.page, files: r.files, score: r.score, say: r.say, code: r.code, codeFile: r.codeFile, steps: r.steps, error: r.error, phases: r.phases, turn: r.turn, tokens: r.tokens, cost: r.cost, written: r.written, lines: r.lines, show: r.show, map: r.map, ai: publicAi(r.ai) });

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

function startRun(prompt, rules, show, from) {
  const n = runs.length + 1;
  const base = BASE;
  const dir = path.join(base, `v${n}`);
  fs.mkdirSync(dir);
  // A seeded run starts from the project as given, or from where an earlier version stopped.
  const start = SEED && from && runs[from - 1] ? runs[from - 1] : null;
  if (SEED) copyProject(start ? start.dir : SEED, dir);
  if (rules && RULES_FILE) fs.copyFileSync(RULES_FILE, path.join(dir, 'CLAUDE.md'));
  if (rules && SKILL) fs.cpSync(SKILL, path.join(dir, '.claude', 'skills', path.basename(SKILL)), { recursive: true });
  fs.writeFileSync(path.join(base, `v${n}.prompt.md`), prompt + '\n');
  const run = { base, gone: false, from: start ? start.n : 0, build: null, diff: null, n, dir, prompt, rules, status: 'running', startedAt: Date.now(), seconds: 0, page: null, files: [], score: null, say: '', code: '', codeFile: '', steps: [], error: '', phases: [], turn: 0, tokens: 0, cost: null, written: [], lines: 0, show: Boolean(show), map: null, ai: null };
  runs.push(run);

  const args = ['--setting-sources', 'project', '--strict-mcp-config', '--settings', SETTINGS, '--model', MODEL, '--effort', EFFORT,
    '--permission-mode', 'acceptEdits', '--output-format', 'stream-json', '--verbose', '--include-partial-messages'];
  // The rules file asks the agent to run its own tests, so that one command is allowed, as in run 3.
  if (rules && SCEN.allowedCommand) args.push('--allowedTools', `Bash(${SCEN.allowedCommand})`);
  // A skill is called by its name, as a person would type it: /explain-code and then the request.
  const useSkill = rules && SKILL && SCEN.skillCommand;
  args.push('-p', useSkill ? `/${path.basename(SKILL)} ${prompt}` : prompt);
  const child = spawn('claude', args, { cwd: dir, env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  run.child = child;
  send({ type: 'start', run: publicRun(run) });

  // A phase is one step of the loop the diagram draws: the request goes to Claude Code,
  // Claude Code asks the model, the model answers with words or with a tool call, Claude
  // Code runs the tool and tells the model what happened, and so on until the model is done.
  const phase = (name, detail = {}) => { if (run.gone) return; const ph = { name, turn: run.turn, ...detail }; run.phases.push(ph); send({ type: 'phase', n, phase: ph }); };
  run.phase = phase;
  phase('send');
  if (useSkill) queueMicrotask(() => step(`The lab typed /${path.basename(SKILL)} before the request`));
  const calls = new Map(); // tool call id -> which tool, and which file

  // Steps go on a projector, so folder names are shortened.
  const step = (raw) => { if (run.gone) return; const text = raw.split(dir).join('.').split(home).join('~'); run.steps.push(text); send({ type: 'step', n, text }); };
  const blocks = new Map(); // content block index -> what is being written
  let buffer = '';
  let stderr = '';
  child.stderr.on('data', (d) => { stderr += d; });
  child.stdout.on('data', (data) => {
    if (run.gone) return;
    buffer += data;
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl);
      buffer = buffer.slice(nl + 1);
      let e;
      try { e = JSON.parse(line); } catch { continue; }
      if (e.type === 'stream_event') handleStream(e.event);
      else if (e.type === 'user') {
        // Claude Code ran the tool the model asked for and is sending the result back.
        const results = (e.message && Array.isArray(e.message.content) ? e.message.content : []).filter((c) => c.type === 'tool_result');
        for (const r of results) {
          const ok = !r.is_error;
          const call = calls.get(r.tool_use_id) || { name: '', file: '', command: '' };
          if (ok && (call.name === 'Write' || call.name === 'Edit') && call.file && !run.written.includes(call.file)) run.written.push(call.file);
          // A call that is not ok was either refused by Claude Code, or it ran and failed.
          const said = typeof r.content === 'string' ? r.content : Array.isArray(r.content) ? r.content.map((c) => c.text || '').join(' ') : '';
          const denied = !ok && /permission|requires approval|haven't granted|not allowed|was blocked|denied/i.test(said);
          phase('tool', { tool: call.name, ok, denied, file: call.file, command: call.command });
        }
      } else if (e.type === 'result') {
        if (typeof e.total_cost_usd === 'number') run.cost = e.total_cost_usd;
        if (e.usage && typeof e.usage.output_tokens === 'number') run.tokens = e.usage.output_tokens;
      }
      else if (e.type === 'result' && e.is_error) run.error = String(e.result || 'The session ended with an error.').slice(0, 400);
    }
  });

  function handleStream(ev) {
    if (ev.type === 'message_start') { blocks.clear(); run.turn++; phase('ask'); }
    if (ev.type === 'content_block_start') {
      const b = ev.content_block;
      blocks.set(ev.index, { type: b.type, name: b.name, id: b.id, json: '', sent: 0, announced: false });
      if (b.type === 'thinking') { step('Thinking'); phase('think'); }
      if (b.type === 'tool_use') { calls.set(b.id, { name: b.name, file: '', command: '' }); phase('call', { tool: b.name }); }
      if (b.type === 'text') phase('answer');
      if (b.type === 'text' && run.say) { run.say += '\n\n'; send({ type: 'say', n, text: '\n\n' }); }
    }
    if (ev.type === 'content_block_delta') {
      const b = blocks.get(ev.index);
      if (!b) return;
      if (ev.delta.type === 'text_delta') { run.say += ev.delta.text; send({ type: 'say', n, text: ev.delta.text }); }
      if (ev.delta.type === 'input_json_delta') {
        b.json += ev.delta.partial_json;
        if (!b.announced) {
          // A field counts once its closing quote has arrived, so the name is complete.
          const whole = (key) => {
            const m = new RegExp(`"${key}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`).exec(b.json);
            if (!m) return null;
            try { return JSON.parse(`"${m[1]}"`); } catch { return null; }
          };
          const file = whole('file_path');
          const command = whole('command');
          const skill = whole('skill');
          if (b.name === 'Skill' && skill) { b.announced = true; calls.get(b.id).file = skill; step(`Loading the skill ${skill}`); }
          if (file && calls.has(b.id)) calls.get(b.id).file = path.basename(file);
          if (command && calls.has(b.id)) calls.get(b.id).command = command.split(dir).join('.').split(home).join('~').slice(0, 120);
          if (b.name === 'Write' && file) { b.announced = true; run.codeFile = path.basename(file); run.code = ''; step(`Writing ${run.codeFile}`); send({ type: 'codefile', n, file: run.codeFile }); }
          else if (b.name === 'Edit' && file) { b.announced = true; step(`Editing ${path.basename(file)}`); }
          else if (b.name === 'Read' && file) { b.announced = true; step(`Reading ${path.basename(file)}`); }
          else if (b.name === 'Bash' && command) { b.announced = true; step(`Running: ${command.slice(0, 80)}`); }
        }
        if (b.name === 'Write' && b.announced) {
          const content = partialField(b.json, 'content');
          if (content !== null && content.length > b.sent) {
            const text = content.slice(b.sent);
            b.sent = content.length;
            run.code += text;
            run.lines += text.split('\n').length - 1;
            send({ type: 'code', n, text });
          }
        }
      }
    }
  }

  const timer = setTimeout(() => { run.error = `Stopped after ${MAX_SECONDS} seconds.`; child.kill('SIGTERM'); }, MAX_SECONDS * 1000);
  child.on('error', (err) => { run.error = `Could not start claude: ${err.message}`; });
  child.on('close', (code) => {
    clearTimeout(timer);
    run.child = null;
    if (run.gone) return; // the lab was reset while this run was going
    run.seconds = Math.round((Date.now() - run.startedAt) / 1000);
    fs.writeFileSync(path.join(base, `v${n}.answer.md`), run.say + '\n');
    if (run.status === 'stopped') run.error = 'Stopped.';
    else if (code !== 0 && !run.error) run.error = (stderr.trim().split('\n').pop() || `claude ended with code ${code}`).slice(0, 400);
    if (SEED) run.diff = projectDiff(SEED_COPY, dir);
    if (BUILD) phase('build');
    // The lab builds the project itself. It does not take the agent's word that it works.
    runBuild(dir, (build) => {
      if (run.gone) return;
      run.build = build;
      run.files = fs.readdirSync(dir).filter((f) => !f.startsWith('.') && f !== 'CLAUDE.md' && !f.startsWith('test-results') && f !== 'screenshots').sort();
      run.page = run.files.includes('index.html') ? 'index.html' : run.files.find((f) => f.endsWith('.html')) || null;
      if (ANSWER_PAGE) {
        // The explanation is the page: the one the AI wrote, or its chat answer put on a page.
        const made = run.files.filter((f) => f.endsWith('.html') && !(seedInfo && seedInfo.files.includes(f)));
        run.page = made.includes(ANSWER_PAGE) ? ANSWER_PAGE : made[0] || null;
        if (!run.page && run.say.trim()) { fs.writeFileSync(path.join(dir, 'answer.html'), answerHtml(run.say)); run.page = 'answer.html'; run.files.push('answer.html'); }
      }
      if (run.status !== 'stopped') run.status = run.page || BUILD ? 'done' : 'failed';
      if (!run.page && !run.error && !BUILD) run.error = 'The agent did not write a web page.';
      phase(run.page ? 'page' : 'stopped');
      send({ type: 'done', run: publicRun(run) });
      if (run.page || (BUILD && run.status === 'done')) score(run);
    });
  });
  return run;
}

// A short Claude session with no tools to use: it answers a question about text it is given.
function ask(prompt, cwd, onDone, opts = {}) {
  const args = ['--setting-sources', 'project', '--strict-mcp-config', '--settings', SETTINGS, '--model', opts.model || MODEL, '--effort', opts.effort || EFFORT, '--output-format', 'json', '-p', prompt];
  const child = spawn('claude', args, { cwd, env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' }, stdio: ['ignore', 'pipe', 'ignore'] });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  const timer = setTimeout(() => child.kill('SIGTERM'), (opts.seconds || 90) * 1000);
  child.on('error', () => { clearTimeout(timer); onDone('', null); });
  child.on('close', () => { clearTimeout(timer); let text = '', all = null; try { all = JSON.parse(out); text = String(all.result || ''); } catch { text = ''; } onDone(text, all); });
}

// "Compare": a stronger model reads two explanations and the code, and says how they differ.
// It is not told which request or which skill made which one. Its answer is an opinion.
const COMPARE_MODEL = process.env.LAB_COMPARE_MODEL || 'claude-opus-5-5';
const COMPARE_EFFORT = process.env.LAB_COMPARE_EFFORT || 'medium';
const COMPARE_PROMPT = fs.readFileSync(path.join(HERE, 'compare-prompt.md'), 'utf8');
const compares = new Map(); // "2-5" -> the comparison of v2 (A) and v5 (B)
// Everything a run said: its chat answer and the text of the pages it wrote.
function runText(run) {
  let text = run.say.trim();
  for (const f of run.files.filter((x) => /\.(html?|md)$/i.test(x) && x !== 'answer.html' && !(seedInfo && seedInfo.files.includes(x)))) {
    let t = '';
    try { t = fs.readFileSync(path.join(run.dir, f), 'utf8'); } catch { continue; }
    if (/\.html?$/i.test(f)) t = t.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/\s+/g, ' ').replace(/<\/(p|li|div|tr|h[1-6]|section|pre)>/gi, '\n').replace(/<h[1-6][^>]*>/gi, '\n## ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[ \t]+/g, ' ');
    text += `\n\n[It also wrote the file ${f}${/class\s*=\s*["'][^"']*\b(flow|step|diagram)\b|<svg[\s>]/i.test(fs.readFileSync(path.join(run.dir, f), 'utf8')) ? ', which has a diagram of boxes and arrows' : ''}. Its text:]\n${t.trim()}`;
  }
  return text.slice(0, 40_000);
}
function compareRuns(a, b) {
  const key = `${a.n}-${b.n}`;
  const cmp = { key, a: a.n, b: b.n, status: 'running', startedAt: Date.now(), seconds: 0, html: '', cost: null, error: '', model: COMPARE_MODEL };
  compares.set(key, cmp);
  send({ type: 'compare', cmp });
  let code = '';
  for (const f of seedInfo ? seedInfo.files : []) {
    if (!/\.(js|mjs|html|css|json|py|csv|md)$/i.test(f) || code.length > 60_000) continue;
    const lines = fs.readFileSync(path.join(SEED_COPY, f), 'utf8').replace(/\n$/, '').split('\n');
    code += `\n===== ${f} =====\n${lines.map((l, i) => `${String(i + 1).padStart(3)}  ${l}`).join('\n')}\n`;
  }
  const prompt = `${COMPARE_PROMPT}\n# THE CODE (with line numbers)\n${code}\n# EXPLANATION A\n${runText(a)}\n\n# EXPLANATION B\n${runText(b)}\n`;
  const dir = path.join(BASE, `compare-${key}`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'prompt.md'), prompt);
  ask(prompt, dir, (text, all) => {
    if (compares.get(key) !== cmp) return; // the lab was reset
    cmp.seconds = Math.round((Date.now() - cmp.startedAt) / 1000);
    cmp.status = 'done';
    if (all && typeof all.total_cost_usd === 'number') cmp.cost = all.total_cost_usd;
    if (!text.trim()) cmp.error = 'The comparison did not come back. Try again.';
    else { cmp.html = mdHtml(text.trim()); fs.writeFileSync(path.join(dir, 'answer.md'), text.trim() + '\n'); }
    send({ type: 'compare', cmp });
  }, { model: COMPARE_MODEL, effort: COMPARE_EFFORT, seconds: 240 });
}

// Step 1 of checking, for a scenario that has a map prompt: a second Claude session reads
// the page's files and says where its rows, boxes, buttons and amounts are. The checks then
// use that map, so a page that names things in its own way can still be tested.
function mapPage(run, then) {
  if (!MAP_PROMPT) return then(null);
  run.phase('map');
  let files = '';
  for (const f of [run.page, ...run.files.filter((x) => x.endsWith('.js') && !x.startsWith('test'))]) {
    if (files.length > 70_000) break;
    try { files += `\n===== ${f} =====\n${fs.readFileSync(path.join(run.dir, f), 'utf8').slice(0, 60_000)}\n`; } catch { /* skip a file that cannot be read */ }
  }
  const dir = path.join(run.base, `v${run.n}.map`);
  fs.mkdirSync(dir, { recursive: true });
  ask(MAP_PROMPT + files, dir, (answer) => {
    if (run.gone) return;
    let map = null;
    const m = /\{[\s\S]*\}/.exec(answer);
    try { map = m ? JSON.parse(m[0]) : null; } catch { map = null; }
    if (!map || typeof map !== 'object') return then(null);
    const file = path.join(run.base, `v${run.n}.map.json`);
    fs.writeFileSync(file, JSON.stringify(map, null, 2));
    run.map = map;
    send({ type: 'map', n: run.n, map });
    then(file);
  });
}

// Step 2: the scenario's own script runs the checks, some from the full request and some
// from the rules file. It reports each check as it ends.
function score(run) {
  send({ type: 'scoring', n: run.n });
  mapPage(run, (mapFile) => {
    run.phase('check');
    const args = [TESTS, run.dir, run.page || 'index.html', '--fast'];
    if (SEED) args.push('--seed', SEED_COPY, '--answer', path.join(run.base, `v${run.n}.answer.md`));
    if (mapFile) args.push('--map', mapFile);
    if (run.show && CAN_WATCH) args.push('--show');
    const child = spawn('node', args, { stdio: ['ignore', 'pipe', 'ignore'] });
    run.checker = child;
    let buffer = '';
    child.stdout.on('data', (data) => {
      if (run.gone) return;
      buffer += data;
      let nl;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl);
        buffer = buffer.slice(nl + 1);
        if (!line.startsWith('@@')) continue;
        let e;
        try { e = JSON.parse(line.slice(2)); } catch { continue; }
        if (e.plan) { run.score = { partial: true, prompt: [0, e.plan.prompt], school: [0, e.plan.school], checks: [] }; continue; }
        if (!run.score || !run.score.partial) continue;
        run.score.checks.push({ id: e.id, kind: e.kind, title: e.title, verdict: e.verdict, why: e.why });
        if (e.verdict === 'PASS') run.score[e.kind === 'prompt' ? 'prompt' : 'school'][0]++;
        send({ type: 'check', n: run.n, score: run.score });
      }
    });
    const finish = () => {
      run.checker = null;
      if (run.gone) return;
      try {
        const r = JSON.parse(fs.readFileSync(path.join(run.dir, 'test-results.json'), 'utf8'));
        run.score = { prompt: r.prompt, school: r.school, checks: r.results.map((c) => ({ id: c.id, kind: c.kind, title: c.title, verdict: c.verdict, why: c.why })) };
      } catch {
        run.score = { failed: true };
      }
      run.phase('scored');
      send({ type: 'score', n: run.n, score: run.score });
    };
    child.on('close', finish);
    child.on('error', finish);
  });
}

// "Claude tests it": a separate Claude session gets a browser tool, opens the page in its
// own Chrome window, does the checks by clicking and typing, and says what it saw. Its
// verdicts are shown beside the script's. They are an opinion, not a measurement.
function aiTest(run) {
  const url = `http://127.0.0.1:${PORT}/runs/${run.n}/${run.page}`;
  const checks = CHECK_LIST.map((c) => `${c.id}. ${c.do} Expect: ${c.expect}`).join('\n');
  const prompt = TESTER_PROMPT.replace('{{URL}}', url).replace('{{CHECKS}}', checks);
  const dir = path.join(run.base, `v${run.n}.aitest`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'prompt.md'), prompt);
  const args = ['--setting-sources', 'project', '--strict-mcp-config', '--mcp-config', BROWSER_MCP, '--settings', SETTINGS, '--model', MODEL, '--effort', EFFORT,
    '--allowedTools', 'mcp__browser', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '-p', prompt];
  const ai = { status: 'running', startedAt: Date.now(), seconds: 0, results: [], step: 'Starting a browser', cost: null, error: '' };
  run.ai = ai;
  const child = spawn('claude', args, { cwd: dir, env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  ai.child = child;
  const tell = () => { if (!run.gone) send({ type: 'ai', n: run.n, ai: publicAi(ai) }); };
  tell();
  const WORDS = { browser_navigate: 'Opening the page', browser_click: 'Clicking', browser_type: 'Typing', browser_fill_form: 'Typing', browser_snapshot: 'Reading the page', browser_press_key: 'Pressing a key', browser_evaluate: 'Reading the page', browser_take_screenshot: 'Looking at the page', browser_resize: 'Resizing the window', browser_handle_dialog: 'Answering a pop-up', browser_select_option: 'Choosing an option', browser_wait_for: 'Waiting' };
  let buffer = '', text = '', stderr = '';
  child.stderr.on('data', (d) => { stderr += d; });
  child.stdout.on('data', (data) => {
    buffer += data;
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl);
      buffer = buffer.slice(nl + 1);
      let e;
      try { e = JSON.parse(line); } catch { continue; }
      if (e.type === 'result') { if (typeof e.total_cost_usd === 'number') ai.cost = e.total_cost_usd; if (e.is_error) ai.error = String(e.result || '').slice(0, 300); }
      if (e.type !== 'stream_event') continue;
      const ev = e.event;
      if (ev.type === 'content_block_start' && ev.content_block.type === 'tool_use') { ai.step = WORDS[ev.content_block.name.replace('mcp__browser__', '')] || 'Using the browser'; tell(); }
      if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
        text += ev.delta.text;
        let end;
        while ((end = text.indexOf('\n')) >= 0) { readResult(text.slice(0, end)); text = text.slice(end + 1); }
      }
      if (ev.type === 'content_block_stop') { readResult(text); text = ''; }
    }
  });
  function readResult(line) {
    const m = /^\s*RESULT\s+(\d+)\s+(PASS|FAIL)\s*[-–:]\s*(.*)$/.exec(line);
    if (!m || ai.results.some((r) => r.id === Number(m[1]))) return;
    ai.results.push({ id: Number(m[1]), verdict: m[2], saw: m[3].trim().slice(0, 200) });
    tell();
  }
  const timer = setTimeout(() => { ai.error = 'Stopped after 10 minutes.'; child.kill('SIGTERM'); }, 600_000);
  const finish = (code) => {
    clearTimeout(timer);
    ai.child = null;
    if (run.gone) return;
    ai.seconds = Math.round((Date.now() - ai.startedAt) / 1000);
    if (ai.status === 'stopped') ai.error = 'Stopped.';
    else if (code !== 0 && !ai.error) ai.error = (stderr.trim().split('\n').pop() || `claude ended with code ${code}`).slice(0, 300);
    if (!ai.results.length && !ai.error) ai.error = 'It finished without reporting a result.';
    ai.status = ai.status === 'stopped' ? 'stopped' : 'done';
    ai.step = '';
    fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify(publicAi(ai), null, 2));
    tell();
  };
  child.on('error', (err) => { ai.error = `Could not start claude: ${err.message}`; finish(1); });
  child.on('close', finish);
}
function publicAi(ai) { return ai ? { status: ai.status, startedAt: ai.startedAt, seconds: ai.seconds, results: ai.results, step: ai.step, cost: ai.cost, error: ai.error } : null; }

// "Reset": stops what is going, forgets every version and starts a new round. The files of
// the old versions stay on disk. Every open page loads again, because `started` changed.
function resetLab() {
  for (const r of runs) {
    r.gone = true;
    if (r.child) r.child.kill('SIGTERM');
    if (r.checker) r.checker.kill('SIGKILL');
    if (r.ai && r.ai.child) r.ai.child.kill('SIGTERM');
  }
  runs.length = 0;
  compares.clear();
  round += 1;
  BASE = path.join(WORK, `round-${round}`);
  fs.mkdirSync(BASE, { recursive: true });
  started = `${stamp}/${round}`;
  send({ type: 'hello', started, runs: [], compares: [] });
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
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
    if (req.method === 'GET' && p.startsWith('/fonts/')) return sendFile(res, FONTS, p.slice(7));
    if (req.method === 'GET' && p === '/api/info') {
      return json(res, 200, { title: SCEN.title, labels: CAN_WATCH ? SCEN.labels : { ...SCEN.labels, noWatch: true }, model: MODEL, effort: EFFORT, work: WORK.replace(home, '~'), rules: RULES_FILE ? fs.readFileSync(RULES_FILE, 'utf8') : SKILL ? fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8') : '', toggle: Boolean(RULES_FILE || SKILL || SCEN.allowedCommand), allowedCommand: SCEN.allowedCommand || '', seed: seedInfo, guide: GUIDE, canAiTest: CHECK_LIST.length > 0, canCompare: Boolean(ANSWER_PAGE), compareModel: COMPARE_MODEL, hasRulesFile: Boolean(RULES_FILE || SKILL), presets: presets() });
    }
    if (req.method === 'GET' && p.startsWith('/seed/') && SEED) {
      return sendFile(res, SEED_COPY, p.slice(6) || 'index.html');
    }
    if (req.method === 'GET' && p === '/api/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write(`data: ${JSON.stringify({ type: 'hello', started, runs: runs.map(publicRun), compares: [...compares.values()] })}\n\n`);
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }
    // The rules file or the skill, as text, for a new tab.
    if (req.method === 'GET' && p === '/rules' && (RULES_FILE || SKILL)) {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(fs.readFileSync(RULES_FILE || path.join(SKILL, 'SKILL.md'), 'utf8'));
    }
    // The files of one version, as a list of links, for a new tab.
    const fl = /^\/files\/(\d+)$/.exec(p);
    if (req.method === 'GET' && fl && runs[Number(fl[1]) - 1]) {
      const run = runs[Number(fl[1]) - 1];
      const changed = new Map((run.diff ? run.diff.files : []).map((f) => [f.file, f]));
      const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const rows = listFiles(run.dir).map((f) => { const c = changed.get(f); return `<li><a href="/runs/${run.n}/${encodeURI(f)}">${esc(f)}</a>${c ? ` <b>${c.status} · +${c.added} −${c.removed}</b>` : ''}</li>`; }).join('\n');
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>v${run.n} · files</title><style>body { font: 20px/1.7 'Courier New', monospace; background: #0B1226; color: #DCE3F3; padding: 30px; } a { color: #FF9A4D; } b { color: #2ECC71; font-weight: 400; margin-left: 1em; } h1 { font: 700 26px Arial, sans-serif; }</style></head><body><h1>v${run.n}: the files in its folder</h1><ul>${rows}</ul></body></html>`);
    }
    if (req.method === 'POST' && p === '/api/compare') {
      const body = await readBody(req);
      const a = runs[Number(body.a) - 1], b = runs[Number(body.b) - 1];
      if (!ANSWER_PAGE || !a || !b || a === b) return json(res, 400, { error: 'Show two versions first: click one, then shift-click another.' });
      if (a.status === 'running' || b.status === 'running') return json(res, 400, { error: 'Wait for both versions to finish.' });
      if ([...compares.values()].some((c) => c.status === 'running')) return json(res, 429, { error: 'A comparison is already running.' });
      compareRuns(a, b);
      return json(res, 200, { ok: true });
    }
    const m = /^\/runs\/(\d+)\/(.*)$/.exec(p);
    if (req.method === 'GET' && m) {
      const run = runs[Number(m[1]) - 1];
      if (!run) { res.writeHead(404).end('No such version'); return; }
      return sendFile(res, run.dir, m[2] || 'index.html');
    }
    if (req.method === 'POST' && p === '/api/run') {
      const body = await readBody(req);
      const prompt = String(body.prompt || '').trim();
      if (!prompt) return json(res, 400, { error: 'Type a request first.' });
      if (prompt.length > 8000) return json(res, 400, { error: 'That request is too long.' });
      if (runs.filter((r) => r.status === 'running').length >= MAX_RUNNING) return json(res, 429, { error: `${MAX_RUNNING} runs are already going. Wait for one to finish.` });
      const run = startRun(prompt, Boolean(body.rules), Boolean(body.show), Number(body.from) || 0);
      return json(res, 200, { n: run.n });
    }
    if (req.method === 'POST' && p === '/api/aitest') {
      const body = await readBody(req);
      const run = runs[Number(body.n) - 1];
      if (!run || !run.page) return json(res, 400, { error: 'That version has no page to test.' });
      if (!CHECK_LIST.length) return json(res, 400, { error: 'This task has no list of checks for Claude to follow.' });
      if (body.stop) { if (run.ai && run.ai.child) { run.ai.status = 'stopped'; run.ai.child.kill('SIGTERM'); } return json(res, 200, { ok: true }); }
      if (runs.some((r) => r.ai && r.ai.status === 'running')) return json(res, 429, { error: 'Claude is already testing a page. Wait for it to finish.' });
      aiTest(run);
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && p === '/api/reset') {
      resetLab();
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && p === '/api/stop') {
      const body = await readBody(req);
      const run = runs[Number(body.n) - 1];
      if (run && run.child) { run.status = 'stopped'; run.child.kill('SIGTERM'); }
      return json(res, 200, { ok: true });
    }
    res.writeHead(404).end('Not found');
  } catch (err) {
    json(res, 400, { error: 'Bad request.' });
  }
});

// Ready-made requests, built from the real request file, so nothing has to be typed from memory.
function presets() {
  // A scenario can list its own: [{ name, text }] or [{ name, file }].
  if (Array.isArray(SCEN.presets)) return SCEN.presets.map((p) => ({ name: p.name, text: p.file ? fs.readFileSync(inScenario(p.file), 'utf8').trimEnd() : p.text }));
  const lines = fs.readFileSync(REQUEST_FILE, 'utf8').trimEnd().split('\n');
  const does = lines.indexOf('What it does:'), rules = lines.indexOf('Rules:'), example = lines.findIndex((l) => l.startsWith('Example:'));
  const part = (a, b) => lines.slice(a, b).join('\n').trim();
  return [
    { name: 'Eight words', text: SCEN.oneLine },
    { name: 'What it does', text: `${lines[0]}\n\n${part(does, rules)}` },
    { name: 'What it does + how it behaves', text: `${lines[0]}\n\n${part(does, rules)}\n\n${part(rules, example)}` },
    { name: 'The full request', text: lines.join('\n') },
  ];
}

server.listen(PORT, HOST, () => {
  console.log(`${SCEN.title}: http://127.0.0.1:${PORT}`);
  console.log(`Model ${MODEL}, effort ${EFFORT}. Runs are saved in ${WORK}`);
});
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { for (const r of runs) { if (r.child) r.child.kill('SIGTERM'); if (r.ai && r.ai.child) r.ai.child.kill('SIGTERM'); } process.exit(0); });
