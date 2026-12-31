// December 31 state pass: every licensed state's mortgage protection article names the official sources behind its
// foreclosure lines, carries the federal 120-day rule, and no longer claims more than those sources show.
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync } = require('node:fs'), { join } = require('node:path');
const read = f => readFileSync(join(__dirname, '../..', f), 'utf8');
const NAMES = { ohio: 'Ohio', georgia: 'Georgia', 'north-carolina': 'North Carolina', 'south-carolina': 'South Carolina', tennessee: 'Tennessee',
  kentucky: 'Kentucky', indiana: 'Indiana', michigan: 'Michigan', wisconsin: 'Wisconsin', texas: 'Texas' };
// Official hosts only: state courts, legislatures, attorneys general, agencies, the CFPB and the VA, plus the
// Tennessee Secretary of State's rules host (publications.tnsosfiles.com).
const OFFICIAL = /^https:\/\/(?:(?:[a-z0-9.-]+\.)?gov|publications\.tnsosfiles\.com)\//;
const page = s => read(`articles/${s}-mortgage-protection-final-expense/index.html`);

for (const [slug, name] of Object.entries(NAMES)) test(name + ': sources section with official links and the 120-day rule', () => {
  const html = page(slug), sec = html.match(new RegExp(`<h2>Where these ${name} rules come from</h2>(.*?)</section>`, 's'));
  assert.ok(sec, 'sources section');
  const links = [...sec[1].matchAll(/<li><a href="([^"]+)" rel="noopener">[^<]+<\/a><\/li>/g)].map(m => m[1]);
  assert.ok(links.length >= 2, 'at least two sources');
  for (const u of links) assert.match(u, OFFICIAL, u);
  assert.ok(links.includes('https://files.consumerfinance.gov/f/documents/08042016_cfpb_Mortgage_Servicing_Factsheet_on_Delinquency.pdf'));
  assert.match(sec[1], /checked the [A-Za-z ]+ foreclosure lines on this page against these official sources on December 31, 2026/);
  assert.ok(html.includes('until the loan is more than 120 days behind.'));
  assert.ok(html.includes('Updated December&nbsp;31,&nbsp;2026.') && html.includes('"dateModified":"2026-12-31"'));
  // The sources sit just before the state help section.
  assert.ok(html.indexOf(`<h2>Where these ${name} rules come from</h2>`) < html.indexOf('<h2>Where to get help from the state</h2>'));
});

test('the three states with deeper guides link to them', () => {
  for (const [slug, file] of [['georgia', 'georgia.html'], ['north-carolina', 'north-carolina.html'], ['tennessee', 'tennessee.html']])
    assert.ok(page(slug).includes(`<a href="../../${file}">`), slug);
});

test('Texas and Michigan lines claim no more than the sources show', () => {
  const tx = page('texas'), mi = page('michigan');
  assert.doesNotMatch(tx, /most home loans/i);
  assert.ok(tx.includes('When a Texas deed of trust includes a power of sale, the lender can sell the house without going to court.'));
  assert.equal(tx.split('When the deed of trust includes a power of sale, a Texas lender can sell without going to court.').length, 3); // answer and FAQ data
  assert.doesNotMatch(mi, /Most Michigan foreclosures/);
  assert.ok(mi.includes('Many Michigan mortgages can be foreclosed without a court case'));
});
