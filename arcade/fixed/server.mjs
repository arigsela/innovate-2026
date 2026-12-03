// Tap Rush: a small arcade game with a leaderboard, for a class. The players and scores
// are made up.
//
//   node server.mjs        then open http://127.0.0.1:8080
//
// The page and the game are in public/. The leaderboard rules are in leaderboard.mjs.
// The scores are kept in memory: they start again from starter-scores.txt at each start.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addScore, topScores } from './leaderboard.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(HERE, 'public');
const HOST = process.env.ARCADE_HOST || '127.0.0.1';
const PORT = Number(process.env.ARCADE_PORT || 8080);
// Which copy of the code is running. The deploy sets it, and the page shows it.
const VERSION = process.env.ARCADE_VERSION || 'dev';
const STARTED = Date.now();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

// Only the coach may empty the board. The key is not in the code: whoever starts the app
// sets it in the environment. With no key set, nobody can reset the board.
const ADMIN_KEY = process.env.ARCADE_ADMIN_KEY || '';
function isCoach(given) {
  if (!ADMIN_KEY || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest(), b = crypto.createHash('sha256').update(ADMIN_KEY).digest();
  return crypto.timingSafeEqual(a, b);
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
      const entry = addScore(scores, form.get('name') || '', form.get('score'));
      if (!entry) return json(res, 400, { error: 'That is not a score a round can give.' });
      return json(res, 200, { saved: entry, board: topScores(scores) });
    }
    // The coach's button: empty the board and start again from the starter scores.
    if (req.method === 'POST' && url.pathname === '/api/admin/reset') {
      if (!isCoach(req.headers['x-admin-key'])) return json(res, 403, { error: 'Only the coach can do that.' });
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
