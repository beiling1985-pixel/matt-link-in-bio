// Guards the county sale-price snapshots. Run: node --test .github/tests/county-seo.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const read = f => readFileSync(join(__dirname, '../..', f), 'utf8');
const DISCLAIMER = 'Based on public county property transfer records; figures are sale prices, not loan balances.';
const snapshots = [
  { page: 'local/akron-oh/index.html', id: 'stark-oh', heading: 'Stark County, Ohio',
    figures: ['258 home sales to individual buyers', 'from November 30 through December 24, 2026', 'median sale price was about $223,300', '$160,000 to $308,000',
      '44646 (33 sales)', '44601 (25 sales)', '44720 (24 sales)', 'November 30, 2026 to December 24, 2026', 'Akron is in Summit County'] },
  { page: 'local/cincinnati-oh/index.html', id: 'hamilton-oh', heading: 'Hamilton County, Ohio',
    figures: ['168 Hamilton County, Ohio home sales', 'sales to individual buyers', 'from November 30 through December 16, 2026', 'above about $297,000', '$222,600 and $435,000',
      '45212 (14 sales)', '45236 (11 sales)', '45209 (9 sales)', 'November 30, 2026 to December 16, 2026'] },
  { page: 'local/nashville-tn/index.html', id: 'rutherford-tn', heading: 'Rutherford County, Tennessee',
    figures: ['154 home sales to individual buyers', 'from November 27 through December 18, 2026', 'median sale price was about $407,500', '$319,900 to $546,700',
      '37128 (30 sales)', '37129 (28 sales)', '37167 (26 sales)', 'November 27, 2026 to December 18, 2026', 'Nashville is in Davidson County'] },
];
const sections = html => [...html.matchAll(/<section class="sec county-snapshot" data-county="([a-z-]+)">.*?<\/section>/gs)];

for (const { page, id, heading, figures } of snapshots) test(page + ': ' + heading + ' snapshot', () => {
  const html = read(page), found = sections(html);
  assert.deepEqual(found.map(m => m[1]), [id]);
  const [section] = found[0], at = found[0].index;
  assert.ok(at > html.indexOf('<div class="board">') && at < html.indexOf('<section class="ask"'), 'sits in the main content, before the quote block');
  assert.ok(section.match(/<h2>(.*?)<\/h2>/)[1].includes(heading));
  assert.ok(section.includes(DISCLAIMER));
  assert.ok(section.includes('not every sale in the area'));
  assert.ok(section.includes('href="../../price/"'));
  for (const figure of figures) assert.ok(section.includes(figure), 'missing ' + figure);
  assert.doesNotMatch(section, /all closings/i);
});

test('snapshots carry no personal details, source links or editor notes', () => {
  for (const { page } of snapshots) {
    const [section] = sections(read(page))[0];
    assert.doesNotMatch(section, /\b\d{1,6}\s+(?:[A-Z][a-z]+\s+){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Court|Ct|Boulevard|Blvd|Way|Circle|Cir|Place|Pl)\b/, page);
    assert.doesNotMatch(section, /buyer[\s_-]*name|owner[\s_-]*name|grantee|grantor|parcel/i, page);
    assert.doesNotMatch(section, /https?:|www\.|\.gov\b|<!--/i, page);
    for (const [, href] of section.matchAll(/href="([^"]*)"/g)) assert.ok(['../../price/', '../../mortgage-quote/'].includes(href), page + ' ' + href);
  }
});

test('online quote submission stays switched off', () => {
  assert.match(read('quote-submit.js'), /const ENABLED = false;/);
});
