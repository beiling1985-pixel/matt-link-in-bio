// Guards the privacy and SMS pages that text-message (A2P 10DLC) reviewers read. Run: node --test .github/tests/a2p-compliance.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs'), { join } = require('node:path');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const HOST = 'https://beilingagency.com/', PRIVACY = 'privacy/index.html', SMS = 'sms-terms/index.html';
const CLAUSE = 'No mobile information will be shared with third parties/affiliates for marketing/promotional purposes. All the above categories exclude text messaging originator opt-in data and consent; this information will not be shared with any third parties.';
// Only the words in <main>, so the shared footer can't satisfy a check.
const body = f => read(f).match(/<main.*<\/main>/s)[0].replace(/<\/?(?:strong|b|a)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const has = (text, lines) => { for (const line of lines) assert.ok(text.includes(line), 'missing: ' + line); };

test('both pages exist, can be indexed and name the business', () => {
  for (const f of [PRIVACY, SMS]) {
    assert.ok(existsSync(join(root, f)), f);
    assert.match(read(f), /name="robots" content="index,follow/, f);
    has(body(f), ['Matt Beiling', 'Beiling Agency', 'Medina, Ohio', 'NPN 20440165', 'beiling1985@gmail.com', '470-470-3871']);
  }
});

test('the privacy page carries the non-sharing clause word for word, after the sharing categories', () => {
  const text = body(PRIVACY);
  has(text, [CLAUSE]);
  assert.ok(text.indexOf('Who we share it with', text.indexOf('Effective')) < text.indexOf(CLAUSE), '"the above categories" must be above the clause');
});

test('the privacy page says what is collected for quotes and policy reviews', () => {
  has(body(PRIVACY), ['What we collect', 'life insurance, mortgage protection or final expense quote', 'policy review', 'phone number', 'email address', 'Text message consent']);
});

test('the SMS page describes the program and how people opt in', () => {
  has(body(SMS), ['Appointment reminders', 'Quote follow-ups', 'Policy-review updates', 'How you opt in', 'Consent to receive texts is not a condition of any purchase.',
    'No mobile information will be shared with third parties/affiliates for marketing/promotional purposes.']);
});

test('both pages carry the STOP, HELP, frequency and rates disclosures', () => {
  for (const f of [PRIVACY, SMS]) {
    const text = body(f);
    has(text, ['Message frequency varies', 'Message and data rates may apply', 'Reply STOP to opt out at any time']);
    assert.match(text, /\bHELP for help/, f);
  }
  has(body(SMS), ['Reply HELP for help', 'Carriers are not liable for delayed or undelivered messages.']);
});

test('the two pages link to each other, and the hub footers link to both', () => {
  assert.match(read(SMS).match(/<main.*<\/main>/s)[0], /href="\.\.\/privacy\/"/);
  assert.match(read(PRIVACY).match(/<main.*<\/main>/s)[0], /href="\.\.\/sms-terms\/"/);
  for (const f of ['states/index.html', 'articles/index.html', 'estimator/index.html']) {
    const footer = read(f).match(/<footer>.*<\/footer>/s)[0];
    for (const p of ['privacy', 'sms-terms']) assert.equal(footer.split(`href="../${p}/"`).length, 2, f + ' ' + p);
  }
});

test('both sitemaps list both pages once, in the same order', () => {
  const xml = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]), txt = read('sitemap.txt').trim().split('\n');
  assert.deepEqual(txt, xml);
  for (const p of ['privacy/', 'sms-terms/']) assert.equal(xml.filter(u => u === HOST + p).length, 1, p);
});

test('home keeps its sticky price bar, required disclosures and policy links', () => {
  const { html, part, words } = require('./home-guard.cjs');
  const bar = part(/<div class="bar bar3 up" role="group" aria-label="Reach our team">[^]*?<\/div>\s*<footer>/g);
  assert.match(bar, /data-cta="bar-call" href="tel:\+14704703871">Call<\/a>/);
  assert.match(bar, /data-cta="bar-text" href="sms:\+14704703871\?body=[^"]+">Text<\/a>/);
  assert.match(bar, /data-cta="bar-price" href="price\/">My price<\/a>/);
  const footer = part(/<footer>[^]*<\/footer>/g);
  has(words(footer), [
    'Matthew Beiling, licensed insurance agent, national producer number 20440165.',
    'General information, not legal, tax or medical advice, and not an offer of insurance.',
    "Beiling Agency isn't connected to your mortgage lender or any government agency.",
    'Prices are estimates, not quotes. Coverage, prices and eligibility depend on the insurer, product, state, age and health, and require approval.',
    'Policies have exclusions and limits, and some pay less in the first two years. If this site and your policy disagree, the policy controls.',
    'If you text, Matt or an assistant, including an AI assistant, may respond. Message and data rates may apply. Reply STOP to opt out.'
  ]);
  for (const href of ['privacy/', 'sms-terms/', 'text-us/', 'privacy.html', 'terms.html', 'license.html', 'free-resources.html', 'matt-beiling.html', 'mailto:beiling' + '1985@gmail.com'])
    assert.ok(footer.includes(`href="${href}"`), href);
});
