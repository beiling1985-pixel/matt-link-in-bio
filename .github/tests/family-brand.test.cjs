// Family-brand redesign (December 2026): eight new pages, redirects for the URLs they replace, real booking, one
// price source, honest numbers and the texting rules every other page follows.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { createContext, runInContext } = require('node:vm');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const HOST = 'https://beilingagency.com/';
const CAL = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ2n1hwwm4mWhf7whaZnfbpcGF3cYUKf08p1NcJvCdDRt2KWlV45FBESVoDs8M8b5Y09usIkGmfC?gv=true';
const FAMILY = ['mortgage-protection', 'income-protection', 'final-expenses', 'policy-review', 'how-it-works', 'tools', 'meet-matt', 'faqs'];
const PAGES = ['index.html', ...FAMILY.map(d => d + '/index.html')];
const words = s => s.replace(/<script[^]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/[‘’]/g, "'").replace(/\s+/g, ' ');
const MOVED = { 'mortgage-protection.html': 'mortgage-protection/', 'final-expense.html': 'final-expenses/', 'policy-review.html': 'policy-review/', 'matt-beiling.html': 'meet-matt/',
  'family-life-insurance.html': 'income-protection/', 'family-price.html': 'income-protection/', 'family-protection.html': 'tools/' };

test('every retired URL still answers, and sends visitors (with ?ref= and #hash) to its new page', () => {
  for (const [from, to] of Object.entries(MOVED)) {
    const html = read(from);
    assert.match(html, new RegExp(`<link rel="canonical" href="${HOST}${to}">`), from);
    assert.match(html, new RegExp(`<meta http-equiv="refresh" content="0; url=/${to}">`), from);
    assert.match(html, /<meta name="robots" content="noindex,follow">/, from);
    assert.match(html, /<script src="moved\.js"><\/script>/, from);
    assert.ok(existsSync(join(root, to, 'index.html')), to);
  }
  const moved = read('moved.js');
  assert.match(moved, /location\.replace\(/);
  for (const [from, to] of Object.entries(MOVED)) {
    assert.ok(read(from).indexOf('price/ref.js') >= 0 && read(from).indexOf('price/ref.js') < read(from).indexOf('moved.js'));
    let destination;
    const location = { search: '?ref=a@b.com&src=1234567&partner=Canton%20Ask&age=35', hash: '#compare', replace: href => destination = href };
    const document = { querySelectorAll: () => [], querySelector: () => ({ getAttribute: () => HOST + to }) };
    runInContext(read('price/ref.js') + moved, createContext({ URL, URLSearchParams, location, document }));
    assert.equal(destination, '/' + to + '?ref=canton-ask#compare');
  }
  const sitemap = read('sitemap.txt');
  for (const from of Object.keys(MOVED)) assert.ok(!sitemap.includes(HOST + from + '\n'), from + ' left the sitemap');
  for (const d of FAMILY) assert.ok(sitemap.includes(HOST + d + '/'), d + ' is in the sitemap');
  assert.doesNotMatch(read('_config.yml'), /redesign-src/);
  assert.ok(!existsSync(join(root, 'redesign-src')), 'the staged concept is gone once ported');
});

test('booking is the real Google appointment page, with a phone and text option, and nothing is faked or posted', () => {
  for (const f of PAGES) {
    const html = read(f);
    const books = [...html.matchAll(/<a\b[^>]*href="(https:\/\/calendar\.google\.com[^"]*)"[^>]*>/g)];
    assert.ok(books.length >= 2, f + ' offers booking');
    for (const [tag, href] of books) { assert.equal(href.replace(/&amp;/g, '&'), CAL, f); assert.match(tag, /data-cta="[a-z][-a-z0-9]{0,48}"/, f + ' booking is tagged'); }
    assert.ok(html.includes('href="tel:+14704703871"'), f);
    assert.match(html, /href="sms:\+14704703871\?body=/, f);
    assert.doesNotMatch(html, /<form\b|f-slots|f-meeting|check-time|demo-note/, f + ' has no simulated scheduler or form');
  }
  for (const f of FAMILY.map(d => d + '/index.html')) assert.match(words(read(f)), /What to expect on the call/, f);
  assert.match(read('quote-submit.js'), /ENABLED\s*=\s*false/);
});

test('texts go to the team, so the copy never says "Text Matt", and drafts carry no amounts or private details', () => {
  for (const f of [...PAGES, 'brand.js']) {
    const s = read(f);
    assert.doesNotMatch(s, /(?:text|ask|contact|email|call|hi) Matt\b|Hi%20Matt/i, f);
    for (const [, body] of s.matchAll(/href="sms:\+14704703871\?body=([^"]+)"/g)) assert.match(decodeURIComponent(body), /^Hi Beiling Agency, [^$\d]*$/, f);
  }
  const js = read('brand.js');
  assert.match(js, /encodeURIComponent\('Hi Beiling Agency, '/);
  assert.doesNotMatch(js, /fetch\(|sendBeacon|XMLHttpRequest|localStorage|FormData/);
});

test('one price source: the calculators load /price/quote.js and never carry their own rate table', () => {
  for (const d of ['mortgage-protection', 'income-protection', 'final-expenses']) {
    const html = read(d + '/index.html');
    assert.equal(html.split('<script defer src="../price/quote.js"></script>').length, 2, d);
    assert.match(words(html), /same model as the 30-second price check/, d + ' says where the number comes from');
  }
  const js = read('brand.js');
  assert.match(js, /PRICE\.quote\(/);
  assert.doesNotMatch(js, /RATES\s*=|\brates\s*:\s*\{/, 'no second rate table');
  assert.ok(!existsSync(join(root, 'quote.js')), 'no copy of the price model at the root');
  // The printed tables on the new pages are checked against quote.js by site.test.cjs; make sure they are there.
  for (const [d, kind] of [['mortgage-protection', 'home'], ['income-protection', 'family'], ['final-expenses', 'final']]) assert.match(read(d + '/index.html'), new RegExp(`<table class="costs" data-costs="${kind}">`), d);
  const c = createContext({}); runInContext(read('price/quote.js') + ';globalThis.P=PRICE', c);
  assert.ok(c.P.quote && c.P.lifeRange && c.P.termRange, 'brand.js relies on these');
});

test('the mortgage rule and the funeral figures are stated plainly, with their source', () => {
  const mp = words(read('mortgage-protection/index.html'));
  assert.match(mp, /Covering a few years of payments uses whole life insurance\. Paying off the loan uses term life\./);
  const fe = words(read('final-expenses/index.html'));
  assert.match(fe, /\$8,300 burial or \$6,280 cremation, the 2023 national medians from the National Funeral Directors Association \(NFDA\)/);
  assert.doesNotMatch(fe, /local (?:price|quote)s? (?:of|for) \$8,300/i);
});

test('no invented proof: no case-study percentages, reviews, stars, carrier counts or urgency on the new pages', () => {
  for (const f of PAGES) {
    const text = words(read(f));
    assert.doesNotMatch(text, /\b(?:35|45|103)%/, f);
    assert.doesNotMatch(text, /★|\b\d(?:\.\d)? stars?\b|\b\d+\+? (?:carriers|insurers|families helped|clients)\b|testimonial|limited time|act now|today only|spots? left/i, f);
    assert.doesNotMatch(text, /Bieling/, f + ': it is spelled Beiling');
  }
  assert.doesNotMatch(read('index.html') + read('meet-matt/index.html'), /training\.beilingagency\.com/);
});

test('videos play only when asked, with captions, a poster and a close button', () => {
  let films = 0;
  for (const f of PAGES) {
    const html = read(f);
    for (const [video] of html.matchAll(/<video\b[^]*?<\/video>/g)) {
      films++;
      assert.doesNotMatch(video, /\sautoplay\b/, f);
      assert.match(video, /\spreload="(?:none|metadata)"/, f);
      assert.match(video, /\sposter="[^"]+\.webp"/, f);
      assert.match(video, /<track\b[^>]*kind="captions"[^>]*src="[^"]+\.vtt"/, f);
    }
    if (html.includes('<video')) assert.match(html, /class="f-close-film"/, f + ' can close the film');
  }
  assert.ok(films >= 5, 'five films');
});

test('every family page carries the agency, Matt and its questions in structured data', () => {
  for (const f of PAGES) {
    const graph = JSON.parse(read(f).match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
    const of = t => graph.find(n => n['@type'] === t);
    assert.equal(of('InsuranceAgency').telephone, '+14704703871', f);
    assert.equal(of('Person').identifier.value, '20440165', f);
    assert.equal(of('Person')['@id'], HOST + 'meet-matt/#matt', f);
    if (/<details><summary>/.test(read(f))) assert.ok(of('FAQPage').mainEntity.length >= 4, f);
  }
});

test('family links retain only a valid partner tag and preserve destination options', () => {
  const links = FAMILY.map(d => new URL(HOST + d + '/?view=short#compare'));
  const location = new URL(HOST + '?ref=canton-ask&age=52');
  runInContext(read('price/ref.js'), createContext({ URL, URLSearchParams, location, document: { querySelectorAll: () => links } }));
  links.forEach((a, i) => assert.equal(a.href, HOST + FAMILY[i] + '/?view=short&ref=canton-ask#compare'));
});

test('family footers disclose the license, limits, text handling and contact details', () => {
  for (const f of [...PAGES, 'clickwall.html', 'client-care-preview.html']) {
    const footer = read(f).match(/<footer\b[^]*?<\/footer>/)?.[0] || '';
    for (const text of ['20440165', 'Prices are estimates, not quotes', 'Reply STOP', 'tel:+14704703871', 'mailto:matt@beilingagency.com']) assert.ok(footer.includes(text), f + ' ' + text);
  }
  assert.doesNotMatch(read('clickwall.html'), /<form|fetch\(|script\.google\.com/);
});

test('each visible booking or Talk to Matt action uses the approved contact destination', () => {
  for (const f of PAGES) {
    for (const [, attrs, content] of read(f).matchAll(/<a\b([^>]*)>([^]*?)<\/a>/g)) {
      if (!/^(?:book\b|talk to matt)/i.test(words(content).trim())) continue;
      const href = attrs.match(/href="([^"]+)"/)?.[1];
      assert.ok(href === CAL || /^(?:tel|sms):\+14704703871(?:\?|$)/.test(href), f);
    }
  }
});

test('FAQ result count is present before scripts run and matches the page', () => {
  const html = read('faqs/index.html');
  const count = (html.match(/<details\b/g) || []).length;
  assert.ok(count > 0 && html.includes('class="f-match-count" aria-live="polite">' + count + ' questions</div>'));
});
