// Guards the state articles. Run: node --test .github/tests/articles.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync, readdirSync, existsSync, statSync } = require('node:fs'), { join, posix } = require('node:path');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const HOST = 'https://beilingagency.com/', HUB = 'articles/index.html';
const slugOf = s => s + '-mortgage-protection-final-expense', pageOf = s => `articles/${slugOf(s)}/index.html`;
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
const graph = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
const section = (html, heading) => html.match(new RegExp(`<h2>${heading}</h2>(.*?)</section>`, 's'))[1];

// law: verified foreclosure and spouse or property lines. look: free-look lines. office and phones: the state insurance department.
const STATES = {
  ohio: { name: 'Ohio', office: 'Ohio Department of Insurance', phones: ['800-686-1526'],
    law: ['In Ohio, a lender has to go through the courts to foreclose, so it takes time, but missed payments, interest and fees keep stacking up the whole way.'],
    look: ["Your policy's cover page states the exact number of days."] },
  georgia: { name: 'Georgia', office: 'Georgia Office of Commissioner of Insurance and Safety Fire', phones: ['800-656-2298', '404-656-2070'],
    law: ['a lender can sell the home without going to court once payments stop', 'a notice at least 30 days before the sale and run an ad in the local paper once a week for the four weeks before it', 'first Tuesday of the month',
      'Within 24 months of the death, a surviving spouse, or someone acting for minor children, can ask the probate court', "it doesn't pay off the mortgage"],
    look: ['10 days after you receive an individual life policy to return it for any reason'] },
  'north-carolina': { name: 'North Carolina', office: 'North Carolina Department of Insurance', phones: ['855-408-1212'],
    law: ['foreclose under a power of sale, which starts with a hearing before the county clerk of court instead of a full lawsuit', 'notice at least 10 days before that hearing', 'stays in force for 120 days after you leave', 'within 1 year and 120 days'],
    look: ['at least 10 days after a new life policy is delivered', 'If the policy replaces one you already had, the window is at least 20 days.'] },
  'south-carolina': { name: 'South Carolina', office: 'South Carolina Department of Insurance', phones: ['800-768-3467', '803-737-6180'],
    law: ['In South Carolina, a lender has to go through the courts to foreclose.', 'usually heard by a Master-in-Equity'],
    look: ['South Carolina gives you 10 days after an individual life policy arrives', 'direct-response insurer, the window is 31 days'] },
  tennessee: { name: 'Tennessee', office: 'Tennessee Department of Commerce and Insurance', phones: ['1-800-342-4029', '615-741-2218'],
    law: ['a lender can sell the home through a trustee without going to court, once notices run in a local newspaper and go out by mail'],
    look: ['you have 10 days after buying a life insurance policy to return it for a full refund', 'a replacement policy comes with a 20-day window'] },
  kentucky: { name: 'Kentucky', office: 'Kentucky Department of Insurance', phones: ['800-595-6053', '502-564-6034'],
    law: ['In Kentucky, a lender has to go through the courts to foreclose', 'run by a master commissioner appointed by the circuit judge'],
    look: ['Kentucky gives you 10 days after a life policy is delivered'] },
  indiana: { name: 'Indiana', office: 'Indiana Department of Insurance', phones: ['800-622-4461', '317-232-2395'],
    law: ['In Indiana, a lender has to go through the courts to foreclose, and the family can ask for a settlement conference with the lender once the case is filed.'],
    look: ['Indiana gives you 10 days after an individual life policy is delivered'] },
  michigan: { name: 'Michigan', office: 'Michigan Department of Insurance and Financial Services', phones: ['877-999-6442'],
    law: ["without a court case, by published notice and a sheriff's sale", '6 months to a year to buy the home back, depending on how much was still owed, and much less if the house sits empty'],
    look: ['Michigan gives you 10 days after an individual life policy is delivered'] },
  wisconsin: { name: 'Wisconsin', office: 'Wisconsin Office of the Commissioner of Insurance', phones: ['(800) 236-8517', '(608) 266-3585'],
    law: ['In Wisconsin, a lender has to go through the courts to foreclose', 'a policy bought during the marriage is usually marital property, even if only one spouse owns it', 'your spouse may need to agree in writing'],
    look: ["Your policy's cover page states how many days you have", 'If the new policy replaces one you already had, Wisconsin gives you 30 days.'] },
  texas: { name: 'Texas', office: 'Texas Department of Insurance Help Line', phones: ['800-252-3439', '1-877-611-6742'],
    law: ['at least 20 days to catch up, then post a notice of sale at least 21 days ahead', 'first Tuesday of the month', 'Texas is a community property state, so a policy paid for during the marriage can belong partly to your spouse.'],
    look: ['Your policy states how many days you have to return it for a refund.', 'most companies give at least 10 to 20 days'] }
};
const DISCLOSURE = "Beiling Agency is an independent insurance agency, not an insurance company. Coverage, prices and eligibility vary by insurer, state, age and health, and every application is subject to the insurer's review and approval. Nothing here guarantees approval, a price or savings. This article is general information, not legal, tax or financial advice. Policy details, including the free-look period, are stated in your policy.";
const slugs = Object.keys(STATES);

test('the hub links to all ten articles, and each one links back', () => {
  assert.ok(existsSync(join(root, HUB)));
  assert.deepEqual(readdirSync(join(root, 'articles'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).filter(d => d.endsWith(slugOf(''))).sort(), slugs.map(slugOf).sort()); // comparison-articles.test.cjs guards the rest
  const hub = read(HUB), listed = graph(hub).find(n => n['@type'] === 'ItemList').itemListElement.map(i => i.url);
  assert.deepEqual(listed, slugs.map(s => `${HOST}articles/${slugOf(s)}/`));
  for (const s of slugs) {
    assert.ok(existsSync(join(root, pageOf(s))), s); assert.ok(hub.includes(`href="${slugOf(s)}/"`), s);
    assert.match(read(pageOf(s)), /<p class="crumbs"><a href="\.\.\/">/, s);
  }
});

for (const s of slugs) test(pageOf(s) + ': data, law, free look, state office, disclosure and links', () => {
  const html = read(pageOf(s)), g = graph(html), of = t => g.filter(n => n['@type'] === t), url = `${HOST}articles/${slugOf(s)}/`, state = STATES[s];
  for (const type of ['InsuranceAgency', 'Person', 'WebPage', 'Article', 'FAQPage']) assert.equal(of(type).length, 1, type);
  const [article] = of('Article'), h1 = html.match(/<h1>(.*?)<\/h1>/)[1];
  assert.equal(plain(article.headline), plain(h1)); assert.ok(h1.includes(state.name));
  assert.equal(article.author['@id'], of('Person')[0]['@id']); assert.match(article.dateModified, /^\d{4}-\d\d-\d\d$/); assert.equal(article.mainEntityOfPage['@id'], url + '#page');

  const shown = [...html.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g)].map(m => [plain(m[1]), plain(m[2])]);
  assert.equal(shown.length, 5);
  assert.deepEqual(of('FAQPage')[0].mainEntity.map(q => [plain(q.name), plain(q.acceptedAnswer.text)]), shown);

  const title = html.match(/<title>(.*?)</)[1], desc = html.match(/name="description" content="(.*?)"/)[1];
  for (const k of ['og', 'twitter']) assert.ok(html.includes(`="${k}:title" content="${title}"`) && html.includes(`="${k}:description" content="${desc}"`), k);
  assert.ok(html.includes(`property="og:url" content="${url}"`));

  // Check the visible article itself, so a line that survives only in the FAQ or its data doesn't count.
  const body = plain(html.match(/<main id="main">(.*?)<section class="ask"/s)[1]);
  for (const line of [...state.law, ...state.look]) assert.ok(body.includes(line), line);
  const help = plain(section(html, 'Where to get help from the state'));
  for (const line of [state.office, ...state.phones]) assert.ok(help.includes(line), line);
  assert.ok(plain(html.match(/<h2 id="disclosure">Disclosure<\/h2>(.*?)<\/section>/s)[1]) === DISCLOSURE);

  assert.doesNotMatch(html, /NEEDS CHECK/); assert.doesNotMatch(body, /[[\]*`]/); // no notes or leftover markdown
  assert.doesNotMatch(plain(html.match(/<main.*<\/main>/s)[0]) + title + desc, /cheapest|lowest (?:price|rate)|#\s?1\b|number one|\bbest (?:price|rate)|guaranteed (?:approval|acceptance)|risk[- ]free/i);

  for (const link of ['../', `../../states/${s}/`, '../../estimator/', '../../price/']) assert.ok(html.includes(`href="${link}"`), link);
  assert.match(section(html, 'Get a starting number'), /<a href="\.\.\/\.\.\/price\/">estimator<\/a>/); // /estimator/ shows coverage amounts; only /price/ shows prices
});

test('Ohio and Wisconsin give no general free-look day count until the state confirms one', () => {
  assert.doesNotMatch(section(read(pageOf('ohio')), 'Your free-look window in Ohio'), /\d+[- ]days?/);
  assert.deepEqual(section(read(pageOf('wisconsin')), 'Your free-look window in Wisconsin').match(/\d+[- ]days?/g), ['30 days']);
});

test('every internal link on the hub and articles opens a real file', () => {
  for (const f of [HUB, ...slugs.map(pageOf)]) for (const [, raw] of read(f).matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    if (/^(?:https:|tel:|sms:|mailto:|#)/.test(raw)) continue;
    let p = posix.join(posix.dirname(f), raw.split(/[?#]/)[0]); if (p === '.' || p === './' || p.endsWith('/')) p = posix.join(p, 'index.html');
    assert.ok(!p.startsWith('..') && existsSync(join(root, p)) && statSync(join(root, p)).isFile(), f + ' links to missing ' + raw);
  }
});

test('home keeps its four coverage paths, three steps, contact options and price comparisons', () => {
  const { part, words, links } = require('./home-guard.cjs');
  const walk = part(/<section class="h-walk"[^]*?<\/section>/g), text = words(walk);
  assert.deepEqual(links(walk), ['mortgage-protection.html', 'final-expense.html', 'family-life-insurance.html', 'policy-review.html', 'price/']);
  for (const line of ['Mortgage protection gives your family money for the payments, or enough to pay off the loan.',
    '$10,000 runs about $32–$54 a month at 60, in good health with no tobacco.', '$250,000 for 20 years runs about $45–$70 a month at 35, in good health with no tobacco.',
    'for free, even if you bought it somewhere else.', 'Nobody calls you, because we never ask for your number.', "It's free, and you don't have to buy anything."]) assert.ok(text.includes(line), line);
  const contact = part(/<section class="h-letter" id="exact">[^]*?<\/section>/g);
  assert.match(contact, /data-cta="text" href="sms:\+14704703871\?body=/);
  assert.match(contact, /data-cta="call" href="tel:\+14704703871"/);
  assert.match(contact, /data-cta="book" rel="noreferrer" href="https:\/\/calendar\.google\.com\/calendar\/appointments\/schedules\//);
  assert.match(words(contact), /Matt Beiling, licensed insurance agent based in Medina, Ohio\..*NPN 20440165\./);
  const costs = part(/<section class="h-cost"[^]*?<\/section>/g);
  assert.equal(costs.match(/<th scope="row">\d+<\/th>/g).length, 5);
  assert.match(words(costs), /Reviewed December 2026\..*Your price depends on your exact age, health, tobacco use, state and insurer\./);
  const pair = words(part(/<table class="pair"[^]*?<\/table>/g));
  for (const line of ['15 to 30 years, then it ends', 'Usually available, at a higher price', 'Hard to get', 'Critical period coverage, a whole life policy']) assert.ok(pair.includes(line), line);
});
