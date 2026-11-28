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
// A scenario is a folder with a scenario.json: the request, the rules file and the checks.
// This folder is the House Cup scoreboard. ../prompt-lab-invoice is another.
const SCEN_DIR = path.resolve(process.env.LAB_SCENARIO || HERE);
const SCEN = JSON.parse(fs.readFileSync(path.join(SCEN_DIR, 'scenario.json'), 'utf8'));
const inScenario = (p) => path.resolve(SCEN_DIR, p);
const PORT = Number(process.env.LAB_PORT || SCEN.port || 4173);
const MODEL = process.env.LAB_MODEL || 'claude-haiku-5-5';
const EFFORT = process.env.LAB_EFFORT || 'low';
const MAX_SECONDS = Number(process.env.LAB_MAX_SECONDS || 300);
const MAX_RUNNING = 4;
const RULES_FILE = inScenario(SCEN.rulesFile);
const REQUEST_FILE = inScenario(SCEN.requestFile);
const TESTS = inScenario(SCEN.checks);
const MAP_PROMPT = SCEN.mapPrompt ? fs.readFileSync(inScenario(SCEN.mapPrompt), 'utf8') : '';
const CHECK_LIST = SCEN.checksList ? JSON.parse(fs.readFileSync(inScenario(SCEN.checksList), 'utf8')) : [];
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

const runs = []; // one entry per version
const clients = new Set(); // open event streams

function send(event) {
  const line = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of clients) res.write(line);
}
const publicRun = (r) => ({ n: r.n, prompt: r.prompt, rules: r.rules, status: r.status, seconds: r.seconds, startedAt: r.startedAt, page: r.page, files: r.files, score: r.score, say: r.say, code: r.code, codeFile: r.codeFile, steps: r.steps, error: r.error, phases: r.phases, turn: r.turn, tokens: r.tokens, cost: r.cost, written: r.written, lines: r.lines, show: r.show, map: r.map, ai: publicAi(r.ai) });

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

function startRun(prompt, rules, show) {
  const n = runs.length + 1;
  const dir = path.join(WORK, `v${n}`);
  fs.mkdirSync(dir);
  if (rules) fs.copyFileSync(RULES_FILE, path.join(dir, 'CLAUDE.md'));
  fs.writeFileSync(path.join(WORK, `v${n}.prompt.md`), prompt + '\n');
  const run = { n, dir, prompt, rules, status: 'running', startedAt: Date.now(), seconds: 0, page: null, files: [], score: null, say: '', code: '', codeFile: '', steps: [], error: '', phases: [], turn: 0, tokens: 0, cost: null, written: [], lines: 0, show: Boolean(show), map: null, ai: null };
  runs.push(run);

  const args = ['--setting-sources', 'project', '--strict-mcp-config', '--settings', SETTINGS, '--model', MODEL, '--effort', EFFORT,
    '--permission-mode', 'acceptEdits', '--output-format', 'stream-json', '--verbose', '--include-partial-messages'];
  // The rules file asks the agent to run its own tests, so that one command is allowed, as in run 3.
  if (rules && SCEN.allowedCommand) args.push('--allowedTools', `Bash(${SCEN.allowedCommand})`);
  args.push('-p', prompt);
  const child = spawn('claude', args, { cwd: dir, env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  run.child = child;
  send({ type: 'start', run: publicRun(run) });

  // A phase is one step of the loop the diagram draws: the request goes to Claude Code,
  // Claude Code asks the model, the model answers with words or with a tool call, Claude
  // Code runs the tool and tells the model what happened, and so on until the model is done.
  const phase = (name, detail = {}) => { const ph = { name, turn: run.turn, ...detail }; run.phases.push(ph); send({ type: 'phase', n, phase: ph }); };
  run.phase = phase;
  phase('send');
  const calls = new Map(); // tool call id -> which tool, and which file

  // Steps go on a projector, so folder names are shortened.
  const step = (raw) => { const text = raw.split(dir).join('.').split(home).join('~'); run.steps.push(text); send({ type: 'step', n, text }); };
  const blocks = new Map(); // content block index -> what is being written
  let buffer = '';
  let stderr = '';
  child.stderr.on('data', (d) => { stderr += d; });
  child.stdout.on('data', (data) => {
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
          const call = calls.get(r.tool_use_id) || { name: '', file: '' };
          if (ok && (call.name === 'Write' || call.name === 'Edit') && call.file && !run.written.includes(call.file)) run.written.push(call.file);
          phase('tool', { tool: call.name, ok, file: call.file });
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
      if (b.type === 'tool_use') { calls.set(b.id, { name: b.name, file: '' }); phase('call', { tool: b.name }); }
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
          if (file && calls.has(b.id)) calls.get(b.id).file = path.basename(file);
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
    run.seconds = Math.round((Date.now() - run.startedAt) / 1000);
    run.files = fs.readdirSync(dir).filter((f) => !f.startsWith('.') && f !== 'CLAUDE.md' && !f.startsWith('test-results') && f !== 'screenshots').sort();
    run.page = run.files.includes('index.html') ? 'index.html' : run.files.find((f) => f.endsWith('.html')) || null;
    if (run.status === 'stopped') run.error = 'Stopped.';
    else if (code !== 0 && !run.error) run.error = (stderr.trim().split('\n').pop() || `claude ended with code ${code}`).slice(0, 400);
    if (run.status !== 'stopped') run.status = run.page ? 'done' : 'failed';
    if (!run.page && !run.error) run.error = 'The agent did not write a web page.';
    fs.writeFileSync(path.join(WORK, `v${n}.answer.md`), run.say + '\n');
    phase(run.page ? 'page' : 'stopped');
    send({ type: 'done', run: publicRun(run) });
    if (run.page) score(run);
  });
  return run;
}

// A short Claude session with no tools to use: it answers a question about text it is given.
function ask(prompt, cwd, onDone) {
  const args = ['--setting-sources', 'project', '--strict-mcp-config', '--settings', SETTINGS, '--model', MODEL, '--effort', EFFORT, '--output-format', 'json', '-p', prompt];
  const child = spawn('claude', args, { cwd, env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' }, stdio: ['ignore', 'pipe', 'ignore'] });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  const timer = setTimeout(() => child.kill('SIGTERM'), 90_000);
  child.on('error', () => { clearTimeout(timer); onDone(''); });
  child.on('close', () => { clearTimeout(timer); let text = ''; try { text = String(JSON.parse(out).result || ''); } catch { text = ''; } onDone(text); });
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
  const dir = path.join(WORK, `v${run.n}.map`);
  fs.mkdirSync(dir, { recursive: true });
  ask(MAP_PROMPT + files, dir, (answer) => {
    let map = null;
    const m = /\{[\s\S]*\}/.exec(answer);
    try { map = m ? JSON.parse(m[0]) : null; } catch { map = null; }
    if (!map || typeof map !== 'object') return then(null);
    const file = path.join(WORK, `v${run.n}.map.json`);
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
    const args = [TESTS, run.dir, run.page, '--fast'];
    if (mapFile) args.push('--map', mapFile);
    if (run.show) args.push('--show');
    const child = spawn('node', args, { stdio: ['ignore', 'pipe', 'ignore'] });
    let buffer = '';
    child.stdout.on('data', (data) => {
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
  const dir = path.join(WORK, `v${run.n}.aitest`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'prompt.md'), prompt);
  const args = ['--setting-sources', 'project', '--strict-mcp-config', '--mcp-config', BROWSER_MCP, '--settings', SETTINGS, '--model', MODEL, '--effort', EFFORT,
    '--allowedTools', 'mcp__browser', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '-p', prompt];
  const ai = { status: 'running', startedAt: Date.now(), seconds: 0, results: [], step: 'Starting a browser', cost: null, error: '' };
  run.ai = ai;
  const child = spawn('claude', args, { cwd: dir, env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  ai.child = child;
  const tell = () => send({ type: 'ai', n: run.n, ai: publicAi(ai) });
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
    if (req.method === 'GET' && p.startsWith('/fonts/')) return sendFile(res, path.join(REPO, 'assets', 'fonts'), p.slice(7));
    if (req.method === 'GET' && p === '/api/info') {
      return json(res, 200, { title: SCEN.title, labels: SCEN.labels, model: MODEL, effort: EFFORT, work: WORK.replace(home, '~'), rules: fs.readFileSync(RULES_FILE, 'utf8'), presets: presets() });
    }
    if (req.method === 'GET' && p === '/api/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write(`data: ${JSON.stringify({ type: 'hello', runs: runs.map(publicRun) })}\n\n`);
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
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
      const run = startRun(prompt, Boolean(body.rules), Boolean(body.show));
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
  const lines = fs.readFileSync(REQUEST_FILE, 'utf8').trimEnd().split('\n');
  const does = lines.indexOf('What it does:'), rules = lines.indexOf('Rules:'), example = lines.findIndex((l) => l.startsWith('Example:'));
  const part = (a, b) => lines.slice(a, b).join('\n').trim();
  return [
    { name: 'Eight words', text: SCEN.oneLine },
    { name: 'What it does', text: `${lines[0]}\n\n${part(does, rules)}` },
    { name: 'What it does + rules', text: `${lines[0]}\n\n${part(does, rules)}\n\n${part(rules, example)}` },
    { name: 'The full request', text: lines.join('\n') },
  ];
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`${SCEN.title}: http://127.0.0.1:${PORT}`);
  console.log(`Model ${MODEL}, effort ${EFFORT}. Runs are saved in ${WORK}`);
});
process.on('SIGINT', () => { for (const r of runs) { if (r.child) r.child.kill('SIGTERM'); if (r.ai && r.ai.child) r.ai.child.kill('SIGTERM'); } process.exit(0); });
