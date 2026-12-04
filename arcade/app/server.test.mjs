// Tests for the server's checks: the coach's key and the score the browser sends.
// Run them with:  node --test
// Each test starts its own copy of server.mjs on a free port. The coach key is made up
// at random when the tests run, and passed to the server through the environment.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KEY = crypto.randomBytes(16).toString('hex');

function freePort() {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function startServer(extraEnv) {
  const port = await freePort();
  const env = { ...process.env, ARCADE_HOST: '127.0.0.1', ARCADE_PORT: String(port) };
  delete env.ARCADE_ADMIN_KEY; // start from no key, then add the one this test wants
  Object.assign(env, extraEnv);
  const child = spawn(process.execPath, [path.join(HERE, 'server.mjs')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    let out = '';
    child.stdout.on('data', (d) => { out += d; if (out.includes('Tap Rush')) resolve(); });
    child.on('exit', (code) => reject(new Error(`server exited with code ${code}`)));
  });
  return { base: `http://127.0.0.1:${port}`, stop: () => child.kill() };
}

let app;
before(async () => { app = await startServer({ ARCADE_ADMIN_KEY: KEY }); });
after(() => app.stop());

function reset(base, headers) {
  return fetch(`${base}/api/admin/reset`, { method: 'POST', headers });
}

test('the right coach key resets the board', async () => {
  const res = await reset(app.base, { 'x-admin-key': KEY });
  assert.equal(res.status, 200);
});

test('a wrong coach key is refused', async () => {
  const wrongKey = crypto.randomBytes(16).toString('hex'); // random, and never the real key
  const res = await reset(app.base, { 'x-admin-key': wrongKey });
  assert.equal(res.status, 403);
});

test('no coach key is refused', async () => {
  const res = await reset(app.base, {});
  assert.equal(res.status, 403);
});

test('reset is off when the server has no coach key set', async () => {
  const off = await startServer({});
  try {
    const res = await reset(off.base, { 'x-admin-key': KEY });
    assert.equal(res.status, 403);
  } finally {
    off.stop();
  }
});

test('a score that is not a whole number is refused', async () => {
  for (const score of ['abc', '1e9', '-5', '', '12.5']) {
    const res = await fetch(`${app.base}/api/scores`, {
      method: 'POST',
      body: new URLSearchParams({ name: 'Test', score }),
    });
    assert.equal(res.status, 400, `score ${JSON.stringify(score)} should be refused`);
  }
});

test('a normal score is saved', async () => {
  const res = await fetch(`${app.base}/api/scores`, {
    method: 'POST',
    body: new URLSearchParams({ name: 'Test', score: '112' }),
  });
  assert.equal(res.status, 200);
});
