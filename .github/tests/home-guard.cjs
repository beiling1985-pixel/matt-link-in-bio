// Compare the existing flow in sections so adding a trust panel doesn't
// invalidate unrelated article, disclosure and navigation checks.
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const cwd = require('node:path').join(__dirname, '../..');
const git = (...args) => spawnSync('git', args, { cwd, encoding: 'utf8' });

module.exports = (t, pattern) => {
  if (git('rev-parse', '--verify', '--quiet', 'origin/main').status !== 0) return t.skip('origin/main is not available in this checkout');
  const main = git('show', 'origin/main:index.html');
  assert.equal(main.status, 0, main.stderr);
  const current = readFileSync(cwd + '/index.html', 'utf8');
  assert.match(current, pattern);
  assert.deepEqual(current.match(pattern), main.stdout.match(pattern));
};
