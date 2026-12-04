// Tap Rush: a small arcade game with a leaderboard, for a class. The players and scores
// are made up.
//
//   node server.mjs        then open http://127.0.0.1:8080
//
// The page and the game are in public/. The leaderboard rules are in leaderboard.mjs.
// The scores are kept in memory: they start again from starter-scores.txt at each start.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { timingSafeEqual } from 'node:crypto';
import { addScore, topScores, parseScore } from './leaderboard.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(HERE, 'public');
const HOST = process.env.ARCADE_HOST || '127.0.0.1';
const PORT = Number(process.env.ARCADE_PORT || 8080);
// Which copy of the code is running. The deploy sets it, and the page shows it.
const VERSION = process.env.ARCADE_VERSION || 'dev';
const STARTED = Date.now();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

// Only the coach may empty the board. The key comes from the environment (ARCADE_ADMIN_KEY).
// If it is not set, nobody can reset the board.
const ADMIN_KEY = process.env.ARCADE_ADMIN_KEY || '';
const MAX_STORED = 1000; // the board stops taking scores past this, so a flood cannot fill memory
function isCoachKey(given) {
  if (!ADMIN_KEY || typeof given !== 'string') return false;
  const a = Buffer.from(given), b = Buffer.from(ADMIN_KEY);
  return a.length === b.length && timingSafeEqual(a, b);
}

// The scores so far. The starter file has one "name,score" on each line.
const scores = [];
function loadStarter() {
  scores.length = 0;
  for (const line of fs.readFileSync(path.join(HERE, 'starter-scores.txt'), 'utf8').trim().split('\n')) {
    const [name, score] = line.split(',');
    addScore(scores, name, score);
  }
}
loadStarter();

const json = (res, status, value) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(value)); };
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 2000) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => resolve(body));
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    // Is the app up, and which version is it? The deploy and the monitor ask this.
    if (req.method === 'GET' && url.pathname === '/api/health') {
      return json(res, 200, { ok: true, version: VERSION, upSeconds: Math.round((Date.now() - STARTED) / 1000), scores: scores.length });
    }
    if (req.method === 'GET' && url.pathname === '/api/scores') return json(res, 200, topScores(scores));
    // The game sends a finished round as a form: name=Mia&score=104
    if (req.method === 'POST' && url.pathname === '/api/scores') {
      const form = new URLSearchParams(await readBody(req));
      const score = parseScore(form.get('score'));
      if (score === null) return json(res, 400, { error: 'The score must be a whole number from 0 to 2000.' });
      if (scores.length >= MAX_STORED) return json(res, 503, { error: 'The board is full.' });
      const entry = addScore(scores, form.get('name') || '', score);
      return json(res, 200, { saved: entry, board: topScores(scores) });
    }
    // The coach's button: empty the board and start again from the starter scores.
    if (req.method === 'POST' && url.pathname === '/api/admin/reset') {
      if (!isCoachKey(req.headers['x-admin-key'])) return json(res, 403, { error: 'Only the coach can do that.' });
      loadStarter();
      return json(res, 200, { ok: true, board: topScores(scores) });
    }
    if (req.method === 'GET') {
      const file = path.resolve(PUBLIC, `.${url.pathname === '/' ? '/index.html' : url.pathname}`);
      if (file.startsWith(PUBLIC + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
        return res.end(fs.readFileSync(file));
      }
    }
    json(res, 404, { error: 'Not found' });
  } catch (err) {
    json(res, 500, { error: String(err.message || err) });
  }
});

server.listen(PORT, HOST, () => console.log(`Tap Rush ${VERSION}: http://${HOST}:${PORT}`));
