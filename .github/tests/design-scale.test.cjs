// Keeps the design from drifting. Each number is how many different values the stylesheet used on 2026-12-30.
// Reuse an existing value, or one from .agents/skills/beiling-design/patterns.html. When a cleanup lowers a count, lower it here.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const limits = {
  'brand.css': { 'font-size': 83, 'border-radius': 20 },
  'site.css': { 'font-size': 136, 'border-radius': 19 },
  'home.css': { 'font-size': 26, 'border-radius': 4 }
};
const count = (css, property) => new Set([...css.matchAll(new RegExp('(?:^|[;{\\s])' + property + ':([^;}]+)', 'g'))].map(m => m[1].trim())).size;

for (const [file, max] of Object.entries(limits)) test(file + ' adds no new text sizes or corners', () => {
  const css = readFileSync(join(__dirname, '../..', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const property of Object.keys(max)) {
    const used = count(css, property);
    assert.ok(used <= max[property], `${file} now uses ${used} different ${property} values (limit ${max[property]}). Reuse an existing one.`);
  }
});
