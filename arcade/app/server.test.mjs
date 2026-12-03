// Tests for the server's checks. Run them with:  node --test
// The key is made at random each time the tests run, and given to the server through the
// environment. No key is written in this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function freePort() {
  return new Promise((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const port = s.address().port;
      s.close(() => resolve(port));
    });
  });
}

// Starts server.mjs on a free port. adminKey undefined means no key is set.
async function startServer(adminKey) {
  const port = await freePort();
  const env = { ...process.env, ARCADE_PORT: String(port), ARCADE_HOST: '127.0.0.1' };
  delete env.ARCADE_ADMIN_KEY;
  if (adminKey !== undefined) env.ARCADE_ADMIN_KEY = adminKey;
  const child = spawn(process.execPath, [path.join(HERE, 'server.mjs')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    child.stdout.on('data', (d) => { if (String(d).includes('Tap Rush')) resolve(); });
    child.on('exit', () => reject(new Error('the server did not start')));
  });
  return { base: `http://127.0.0.1:${port}`, stop: () => child.kill() };
}

test('the coach reset needs the right key: no key and a wrong key are refused', async () => {
  const KEY = crypto.randomBytes(16).toString('hex');
  const srv = await startServer(KEY);
  try {
    const reset = (headers) => fetch(`${srv.base}/api/admin/reset`, { method: 'POST', headers });
    assert.equal((await reset({})).status, 403, 'no key');
    assert.equal((await reset({ 'x-admin-key': 'not-the-key' })).status, 403, 'wrong key');
    assert.equal((await reset({ 'x-admin-key': KEY })).status, 200, 'right key');
  } finally {
    srv.stop();
  }
});

test('the coach reset is refused when the server has no key set', async () => {
  const srv = await startServer(undefined);
  try {
    const reset = (headers) => fetch(`${srv.base}/api/admin/reset`, { method: 'POST', headers });
    assert.equal((await reset({})).status, 403, 'no key sent');
    assert.equal((await reset({ 'x-admin-key': crypto.randomBytes(16).toString('hex') })).status, 403, 'a key guess');
  } finally {
    srv.stop();
  }
});

test('the server refuses a score that is not a whole number from 0 to 2000', async () => {
  const KEY = crypto.randomBytes(16).toString('hex');
  const srv = await startServer(KEY);
  try {
    const post = (score) => fetch(`${srv.base}/api/scores`, {
      method: 'POST',
      body: new URLSearchParams({ name: 'Eve', score }),
    });
    for (const bad of ['abc', '-5', '1e9', '1.5', '99999', '']) {
      assert.equal((await post(bad)).status, 400, `score ${JSON.stringify(bad)} should be refused`);
    }
    assert.equal((await post('112')).status, 200, 'a valid score is saved');
  } finally {
    srv.stop();
  }
});
