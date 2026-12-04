// Tests for the server's checks: who may reset the board, and which scores are accepted.
// Each test starts the real server on a random port. The coach key is made up fresh on every
// run and given to the server through the environment, so no key is kept in this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function startServer(extraEnv) {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const env = { PATH: process.env.PATH, ARCADE_HOST: '127.0.0.1', ARCADE_PORT: String(port), ...extraEnv };
  const child = spawn(process.execPath, ['server.mjs'], { cwd: HERE, env });
  return new Promise((resolve, reject) => {
    child.on('error', reject);
    child.stdout.on('data', (d) => {
      if (String(d).includes('Tap Rush')) resolve({ child, base: `http://127.0.0.1:${port}` });
    });
  });
}

function reset(base, key) {
  const headers = key === undefined ? {} : { 'x-admin-key': key };
  return fetch(`${base}/api/admin/reset`, { method: 'POST', headers });
}

function postScore(base, score) {
  return fetch(`${base}/api/scores`, { method: 'POST', body: new URLSearchParams({ name: 'Test', score }) });
}

test('the reset works only with the right key', async () => {
  const KEY = crypto.randomBytes(16).toString('hex');
  const { child, base } = await startServer({ ARCADE_ADMIN_KEY: KEY });
  try {
    assert.equal((await reset(base, KEY)).status, 200, 'the right key works');
    assert.equal((await reset(base, 'wrong-key')).status, 403, 'a wrong key is refused');
    assert.equal((await reset(base, KEY + 'x')).status, 403, 'a key that is too long is refused');
    assert.equal((await reset(base)).status, 403, 'no key is refused');
  } finally {
    child.kill();
  }
});

test('the reset is refused for everyone when no key is set', async () => {
  const { child, base } = await startServer({});
  try {
    assert.equal((await reset(base, 'anything')).status, 403);
    assert.equal((await reset(base, '')).status, 403);
  } finally {
    child.kill();
  }
});

test('a score that is not a whole number from 0 to 2000 is refused', async () => {
  const { child, base } = await startServer({});
  try {
    for (const bad of ['Infinity', '-5', '1e9', '', '99999']) {
      assert.equal((await postScore(base, bad)).status, 400, `refused: ${bad}`);
    }
    assert.equal((await postScore(base, '104')).status, 200, 'a normal score is saved');
  } finally {
    child.kill();
  }
});
