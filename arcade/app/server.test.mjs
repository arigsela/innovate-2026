// Tests for the server's checks: the coach key and the score checks.
// The key is made at random each run and given to the server through the environment.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = 30000 + Math.floor(Math.random() * 20000);
const KEY = crypto.randomBytes(16).toString('hex');
const WRONG_KEY = crypto.randomBytes(16).toString('hex');
const BASE = `http://127.0.0.1:${PORT}`;
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };
let child;

before(() => new Promise((resolve, reject) => {
  child = spawn(process.execPath, [path.join(HERE, 'server.mjs')], {
    env: { ...process.env, ARCADE_PORT: String(PORT), ARCADE_ADMIN_KEY: KEY },
  });
  child.stdout.on('data', (d) => { if (String(d).includes('Tap Rush')) resolve(); });
  child.on('error', reject);
  child.on('exit', (code) => reject(new Error(`server exited with code ${code}`)));
}));
after(() => { if (child) child.kill(); });

test('the right coach key resets the board; a wrong key or no key is refused', async () => {
  const right = await fetch(`${BASE}/api/admin/reset`, { method: 'POST', headers: { 'x-admin-key': KEY } });
  assert.equal(right.status, 200);
  const wrong = await fetch(`${BASE}/api/admin/reset`, { method: 'POST', headers: { 'x-admin-key': WRONG_KEY } });
  assert.equal(wrong.status, 403);
  const none = await fetch(`${BASE}/api/admin/reset`, { method: 'POST' });
  assert.equal(none.status, 403);
});

test('the server refuses a score that is not a whole number from 0 to 1000', async () => {
  for (const bad of ['999999', 'Infinity', 'abc', '-5', '1.5', '']) {
    const res = await fetch(`${BASE}/api/scores`, { method: 'POST', headers: FORM, body: `name=Eve&score=${encodeURIComponent(bad)}` });
    assert.equal(res.status, 400, `score "${bad}" should be refused`);
  }
});

test('the server saves a normal score', async () => {
  const res = await fetch(`${BASE}/api/scores`, { method: 'POST', headers: FORM, body: 'name=Ada&score=104' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).saved.score, 104);
});
