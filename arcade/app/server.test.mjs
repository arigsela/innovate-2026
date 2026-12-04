// Tests for the server's rules: who may reset the board, and what scores it accepts.
// Run them with:  node --test
// Each test starts its own server on a free port. The admin key is random for each run
// and is passed to the server through the environment, so no key is written here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KEY = crypto.randomBytes(24).toString('hex');

function freePort() {
  return new Promise((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const port = s.address().port;
      s.close(() => resolve(port));
    });
  });
}

// Starts server.mjs with the given extra environment. Without adminKey, ARCADE_ADMIN_KEY is unset.
async function startServer({ adminKey } = {}) {
  const port = await freePort();
  const env = { ...process.env, ARCADE_PORT: String(port), ARCADE_HOST: '127.0.0.1' };
  delete env.ARCADE_ADMIN_KEY;
  if (adminKey !== undefined) env.ARCADE_ADMIN_KEY = adminKey;
  const child = spawn(process.execPath, [path.join(HERE, 'server.mjs')], { env, stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) {
    try {
      await fetch(`${base}/api/health`);
      return { base, stop: () => child.kill() };
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  child.kill();
  throw new Error('the server did not start');
}

function reset(base, headers = {}) {
  return fetch(`${base}/api/admin/reset`, { method: 'POST', headers });
}

function postScore(base, name, score) {
  return fetch(`${base}/api/scores`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ name, score }),
  });
}

test('the board reset is refused with no key', async () => {
  const s = await startServer({ adminKey: KEY });
  try {
    assert.equal((await reset(s.base)).status, 403);
  } finally {
    s.stop();
  }
});

test('the board reset is refused with a wrong key', async () => {
  const s = await startServer({ adminKey: KEY });
  try {
    assert.equal((await reset(s.base, { 'x-admin-key': KEY + 'x' })).status, 403);
  } finally {
    s.stop();
  }
});

test('the board reset works with the right key', async () => {
  const s = await startServer({ adminKey: KEY });
  try {
    assert.equal((await reset(s.base, { 'x-admin-key': KEY })).status, 200);
  } finally {
    s.stop();
  }
});

test('the board reset is refused when the server has no key set', async () => {
  const s = await startServer();
  try {
    assert.equal((await reset(s.base, { 'x-admin-key': KEY })).status, 403);
  } finally {
    s.stop();
  }
});

test('a score that is not a whole number is refused', async () => {
  const s = await startServer({ adminKey: KEY });
  try {
    for (const bad of ['abc', 'Infinity', '1e308', '-5', '12.5', '']) {
      assert.equal((await postScore(s.base, 'Mia', bad)).status, 400, `score ${JSON.stringify(bad)} should be refused`);
    }
  } finally {
    s.stop();
  }
});

test('a whole-number score is saved', async () => {
  const s = await startServer({ adminKey: KEY });
  try {
    const res = await postScore(s.base, 'Mia', '104');
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.saved.score, 104);
  } finally {
    s.stop();
  }
});

test('the server stops storing scores once the board is full', async () => {
  const s = await startServer({ adminKey: KEY });
  try {
    let refused = 0;
    for (let i = 0; i < 1010; i++) {
      if ((await postScore(s.base, 'Bot', String(i % 100))).status === 503) refused++;
    }
    assert.ok(refused > 0, 'expected some scores to be refused once the cap is reached');
    const health = await (await fetch(`${s.base}/api/health`)).json();
    assert.ok(health.scores <= 1000, `stored ${health.scores} scores, cap is 1000`);
  } finally {
    s.stop();
  }
});

test('no key is written into the code or the public files', async () => {
  const fs = await import('node:fs');
  // A key written as a string literal, e.g. ADMIN_KEY = 'abc', or COACH_KEY = "abc".
  const literalKey = /(ADMIN|COACH)_KEY\s*=\s*['"`]/;
  for (const f of ['server.mjs', 'leaderboard.mjs', 'public/game.js', 'public/index.html']) {
    const text = fs.readFileSync(path.join(HERE, f), 'utf8');
    assert.ok(!literalKey.test(text), `${f} writes a key into the code`);
  }
});
