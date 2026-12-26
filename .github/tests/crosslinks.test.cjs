// Guards the links into the state articles. Run: node --test .github/tests/crosslinks.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync } = require('node:fs'), { join, posix } = require('node:path');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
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

test('home links to all ten states, answers the same nine questions and offers next steps', () => {
  const { part, words, links } = require('./home-guard.cjs');
  const states = part(/<ul class="h-ten"[^]*?<\/ul>/g), own = ['ohio', 'georgia', 'north-carolina', 'tennessee'];
  assert.deepEqual(links(states).sort(), STATES.map(s => own.includes(s) ? s + '.html' : `states/${s}/`).sort());
  const ask = part(/<section class="h-ask">[^]*?<\/section>/g);
  assert.deepEqual([...ask.matchAll(/<summary>(.*?)<\/summary>/g)].map(m => words(m[1])), ['What is mortgage protection insurance?', 'Is mortgage protection the same as PMI?',
    'How much does it cost?', 'Do I need a medical exam?', 'What is final expense insurance?', 'How does term life insurance work?', 'What happens in a policy review?',
    "Can you help if I don't need mortgage protection?", 'Where do you work?']);
  assert.deepEqual(links(part(/<section class="h-next">[^]*?<\/section>/g)), ['life-insurance.html', 'ohio.html', 'learn/', 'price/']);
});

test('home reaches every section of the site, with no link inside another link', () => {
  const { html, links } = require('./home-guard.cjs'), all = new Set(links(html));
  for (const p of ['price/', 'mortgage-quote/', 'final-expense-quote/', 'text-us/', 'states/', HUB, 'learn/', 'privacy/', 'sms-terms/']) assert.ok(all.has(p), 'missing ' + p);
  for (const [, inner] of html.matchAll(/<a\b[^>]*>(.*?)<\/a>/gs)) assert.doesNotMatch(inner, /<a\b/);
});
