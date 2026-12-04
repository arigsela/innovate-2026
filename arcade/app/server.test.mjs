// Tests for the server: who may reset the board, and what scores it accepts.
// Run them with:  node --test
// The key is made at random each time the tests run, and is given to the server
// through the environment. No key is written in this file.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KEY = randomUUID();
const WRONG_KEY = randomUUID();
let base = '';
let child;

function freePort() {
  return new Promise((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

before(async () => {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [path.join(HERE, 'server.mjs')], {
    env: { ...process.env, ARCADE_PORT: String(port), ARCADE_HOST: '127.0.0.1', ARCADE_ADMIN_KEY: KEY },
  });
  await new Promise((resolve, reject) => {
    child.stdout.on('data', (d) => { if (String(d).includes('Tap Rush')) resolve(); });
    child.on('error', reject);
    child.on('exit', () => reject(new Error('server exited early')));
  });
});

after(() => child && child.kill());

const reset = (headers = {}) => fetch(`${base}/api/admin/reset`, { method: 'POST', headers });
const post = (body) => fetch(`${base}/api/scores`, { method: 'POST', body: new URLSearchParams(body) });

test('the coach key resets the board', async () => {
  const res = await reset({ 'x-admin-key': KEY });
  assert.equal(res.status, 200);
});

test('a wrong coach key is refused', async () => {
  const res = await reset({ 'x-admin-key': WRONG_KEY });
  assert.equal(res.status, 403);
});

test('a reset with no coach key is refused', async () => {
  const res = await reset();
  assert.equal(res.status, 403);
});

test('a score that is not a whole number from 0 to 2000 is refused', async () => {
  assert.equal((await post({ name: 'Eve', score: 'abc' })).status, 400);
  assert.equal((await post({ name: 'Eve', score: '-5' })).status, 400);
  assert.equal((await post({ name: 'Eve', score: '99999' })).status, 400);
  assert.equal((await post({ name: 'Eve' })).status, 400);
});

test('a valid score is saved', async () => {
  const res = await post({ name: 'Ok', score: '57' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).saved.score, 57);
});
