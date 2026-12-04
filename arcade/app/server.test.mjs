// Tests for the server's checks: the coach key and the score checks.
// Each run starts the real server with a new random key, passed in through the environment.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KEY = crypto.randomBytes(16).toString('hex');
const PORT = 20000 + Math.floor(Math.random() * 20000);
const BASE = `http://127.0.0.1:${PORT}`;
let child;

before(() => new Promise((resolve, reject) => {
  child = spawn(process.execPath, [path.join(HERE, 'server.mjs')], {
    env: { ...process.env, ARCADE_PORT: String(PORT), ARCADE_ADMIN_KEY: KEY },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  child.once('error', reject);
  child.stdout.on('data', (d) => { if (String(d).includes('Tap Rush')) resolve(); });
}));
after(() => child.kill());

const save = (score) => fetch(`${BASE}/api/scores`, { method: 'POST', body: new URLSearchParams({ name: 'Test', score }) });
const reset = (key) => fetch(`${BASE}/api/admin/reset`, { method: 'POST', headers: key === undefined ? {} : { 'x-admin-key': key } });

test('the reset works with the right key', async () => {
  const res = await reset(KEY);
  assert.equal(res.status, 200);
});

test('the reset is refused with a wrong key or no key', async () => {
  assert.equal((await reset('not-the-key')).status, 403);
  assert.equal((await reset(undefined)).status, 403);
});

test('a score that is not a whole number from 0 to 1000 is refused', async () => {
  const before = await (await fetch(`${BASE}/api/scores`)).json();
  for (const bad of ['abc', '-5', '1.5', '99999']) {
    assert.equal((await save(bad)).status, 400, bad);
  }
  const after = await (await fetch(`${BASE}/api/scores`)).json();
  assert.deepEqual(after, before);
});

test('a valid score is saved', async () => {
  const res = await save('104');
  assert.equal(res.status, 200);
});
