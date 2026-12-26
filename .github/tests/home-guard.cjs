// Shared reading of the home page for the tests that guard its links, disclosures and facts.
// They check what the page must always say and link to, so its design can change without them.
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const html = readFileSync(require('node:path').join(__dirname, '../../index.html'), 'utf8');

// The one block of the page that matches.
const part = pattern => {
  const found = html.match(pattern) || [];
  assert.equal(found.length, 1, 'index.html should have exactly one ' + pattern);
  return found[0];
};
const words = s => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').replace(/ ([.,?])/g, '$1').trim();
const links = s => [...s.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)].map(m => m[1]);

module.exports = { html, part, words, links };
