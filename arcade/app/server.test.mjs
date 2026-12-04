// Tests for the server's rules: who may reset the board, and which scores it accepts.
// Run them with:  node --test
// The admin key is made up at random each run and given to the server through the
// environment. No key is written in this file.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KEY = randomBytes(16).toString('hex');

function freePort() {
  return new Promise((resolve) => {
    const probe = net.createServer().listen(0, '127.0.0.1', () => {
      const port = probe.address().port;
      probe.close(() => resolve(port));
    });
  });
}

function startServer(env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['server.mjs'], {
      cwd: HERE,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (d) => {
      out += d;
      if (out.includes('Tap Rush')) resolve(child);
    });
    child.on('exit', (code) => reject(new Error(`server exited with code ${code}`)));
  });
}

let child, base;

before(async () => {
  const port = await freePort();
  child = await startServer({ ARCADE_PORT: String(port), ARCADE_HOST: '127.0.0.1', ARCADE_ADMIN_KEY: KEY });
  base = `http://127.0.0.1:${port}`;
});

after(() => { if (child) child.kill(); });

test('the coach reset works only with the right key', async () => {
  const none = await fetch(`${base}/api/admin/reset`, { method: 'POST' });
  assert.equal(none.status, 403);

  const wrong = await fetch(`${base}/api/admin/reset`, { method: 'POST', headers: { 'x-admin-key': 'not-the-key' } });
  assert.equal(wrong.status, 403);

  const right = await fetch(`${base}/api/admin/reset`, { method: 'POST', headers: { 'x-admin-key': KEY } });
  assert.equal(right.status, 200);
});

test('a score that is not a whole number from 0 to 1000 is refused', async () => {
  for (const bad of ['abc', '-5', '1.5', '1001', '1e3']) {
    const res = await fetch(`${base}/api/scores`, { method: 'POST', body: new URLSearchParams({ name: 'Eve', score: bad }) });
    assert.equal(res.status, 400, `score ${bad} should be refused`);
  }
  const ok = await fetch(`${base}/api/scores`, { method: 'POST', body: new URLSearchParams({ name: 'Eve', score: '97' }) });
  assert.equal(ok.status, 200);
});
