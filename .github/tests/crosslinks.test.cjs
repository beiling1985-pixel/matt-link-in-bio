// Guards the links into the state articles. Run: node --test .github/tests/crosslinks.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync } = require('node:fs'), { join, posix } = require('node:path');
const { spawnSync } = require('node:child_process');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
const STATES = ['ohio', 'georgia', 'north-carolina', 'south-carolina', 'tennessee', 'kentucky', 'indiana', 'michigan', 'wisconsin', 'texas'];
const HUB = 'articles/', articleOf = s => `articles/${s}-mortgage-protection-final-expense/`;

// Every article page a file links to, as a path from the site root. Comments don't count, and /index.html is the same page as /.
const articleLinks = f => [...read(f).replace(/<!--.*?-->/gs, '').matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)]
  .map(m => m[1].split(/[?#]/)[0]).filter(h => h && !/^[a-z]+:/i.test(h))
  .map(h => posix.join('/', posix.dirname(f), h).slice(1).replace(/(^|\/)index\.html$/, '$1'))
  .filter(p => p.startsWith(HUB));

for (const s of STATES) test(`states/${s}/ links to its own article and no other state's`, () => {
  assert.deepEqual([...new Set(articleLinks(`states/${s}/index.html`))].filter(p => p !== HUB), [articleOf(s)]);
});

test('the states page links to the articles hub and all ten articles', () => {
  const links = articleLinks('states/index.html');
  for (const p of [HUB, ...STATES.map(articleOf)]) assert.ok(links.includes(p), 'missing ' + p);
});

for (const f of ['learn/index.html', 'estimator/index.html']) test(f + ' links to the articles hub', () => {
  assert.ok(articleLinks(f).includes(HUB));
});

test('no link sits inside another link on the pages that carry these links', () => {
  for (const f of ['states/index.html', 'learn/index.html', 'estimator/index.html', ...STATES.map(s => `states/${s}/index.html`)])
    for (const [, inner] of read(f).matchAll(/<a\b[^>]*>(.*?)<\/a>/gs)) assert.doesNotMatch(inner, /<a\b/, f);
});

test('the home page is unchanged from origin/main', t => {
  if (git('rev-parse', '--verify', '--quiet', 'origin/main').status !== 0) return t.skip('origin/main is not available in this checkout');
  const diff = git('diff', 'origin/main', '--', 'index.html');
  assert.equal(diff.status, 0, diff.stderr); assert.equal(diff.stdout, '');
});

test('the home page in the working tree matches HEAD', t => {
  if (git('rev-parse', '--verify', '--quiet', 'HEAD').status !== 0) return t.skip('git history is not available in this checkout');
  const head = git('show', 'HEAD:index.html');
  assert.equal(head.status, 0, head.stderr); assert.ok(read('index.html') === head.stdout, 'index.html differs from HEAD');
});
