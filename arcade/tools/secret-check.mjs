#!/usr/bin/env node
// Looks for a password, key or token written in code. The pull request workflow runs it:
//
//   node arcade/tools/secret-check.mjs arcade/app
//
// It reads every text file in the folders it is given. A line is a finding when a name such
// as key, token, secret or password is given a value in quotes of six characters or more.
// A value read from the environment (process.env) is fine: it is not in the code.
// In a test file (*.test.mjs) one more thing is fine: a value that says it is wrong, such as
// 'wrong-key' or 'not-the-key', because a test must try a key that does not work.
// It is a small check for a class, not a full scanner. It exits with code 1 on a finding.
import fs from 'node:fs';
import path from 'node:path';

const NAME = /(key|token|secret|password|passwd|pwd)/i;
// name = 'value'   name: "value"   'x-name': `value`
const GIVEN = /([\w$'"-]*(?:key|token|secret|password|passwd|pwd)[\w$'"-]*)\s*[:=]\s*(['"`])([^'"`\n]{6,})\2/i;
const SKIP = new Set(['node_modules', '.git']);
// Values a test may write: they name themselves as not the real thing.
const WRONG_ON_PURPOSE = /^(wrong|not|bad|invalid|incorrect|fake|nope|no-)/i;

function filesIn(dir) {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.isSymbolicLink()) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) out = out.concat(filesIn(f)); else if (e.isFile()) out.push(f);
  }
  return out.sort();
}

const roots = process.argv.slice(2);
if (!roots.length) { console.error('Give at least one folder to check.'); process.exit(2); }
let found = 0, read = 0;
for (const root of roots) {
  for (const file of filesIn(root)) {
    const text = fs.readFileSync(file, 'utf8');
    if (text.includes('\u0000')) continue;
    read += 1;
    text.split('\n').forEach((line, i) => {
      const m = NAME.test(line) ? GIVEN.exec(line) : null;
      if (!m) return;
      if (/\.test\.m?js$/.test(file) && WRONG_ON_PURPOSE.test(m[3])) return;
      found += 1;
      // The value is not printed in full: a log is one more place a secret can leak from.
      console.log(`FOUND  ${file}:${i + 1}  ${m[1].replace(/['"]/g, '')} is given a value in the code: "${m[3].slice(0, 3)}…" (${m[3].length} characters)`);
    });
  }
}
console.log(found ? `\n${found} secret${found === 1 ? '' : 's'} written in the code, in ${read} files. Read it from the environment instead.` : `No secret written in the code. ${read} files read.`);
process.exit(found ? 1 : 0);
