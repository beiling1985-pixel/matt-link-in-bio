// Every guide leads to the price tool and keeps a partner's tag. Run: node --test .github/tests/guide-price-links.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join, posix } = require('node:path');
const { runInNewContext } = require('node:vm');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const learn = readdirSync(join(root, 'learn')).filter(f => f.endsWith('.html')).map(f => 'learn/' + f).filter(f => !read(f).includes('http-equiv="refresh"'));
const articles = learn.filter(f => f !== 'learn/index.html');
const states = ['states/index.html', ...readdirSync(join(root, 'states'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => `states/${d.name}/index.html`),
  'ohio.html', 'georgia.html', 'tennessee.html', 'north-carolina.html'];
const counties = readdirSync(join(root, 'local')).filter(d => /-county-[a-z]{2}$/.test(d)).map(d => `local/${d}/index.html`);
const main = html => html.match(/<main\b.*<\/main>/s)[0];
const priceLinks = (f, html) => [...html.matchAll(/<a\b[^>]*\shref="([^"#?]+)[^"]*"/g)].filter(m => !/^[a-z]+:/.test(m[1]) && posix.join(posix.dirname(f), m[1]) === 'price/');
const types = html => { const found = []; for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(json, (k, v) => { if (k === '@type') found.push(v); return v; }); return found; };

test('the guide lists are complete', () => {
  assert.ok(articles.length >= 13); assert.equal(states.length, 15); assert.equal(counties.length, 7);
});

for (const f of [...learn, ...states, ...counties]) test(f + ': price link, partner tag and honest structured data', () => {
  const html = read(f), body = main(html), links = priceLinks(f, body);
  assert.ok(links.length >= 1 && links.length <= 4, links.length + ' price links');
  assert.equal(html.split(`<script defer src="${posix.relative(posix.dirname(f), 'price/ref.js')}"></script>`).length, 2, 'loads ref.js once');
  const found = types(html);
  assert.ok(found.includes('InsuranceAgency'));
  if (f !== 'learn/index.html') assert.ok(found.includes('FAQPage'));
  for (const t of ['Review', 'AggregateRating', 'Rating']) assert.ok(!found.includes(t), t);
  assert.doesNotMatch(html, /aggregateRating|reviewRating|reviewCount|ratingValue/i);

  // A tag follows the price, family, guide and local journey. Other links and untagged visits stay unchanged.
  const visit = search => {
    const page = 'https://beilingagency.com/' + f, anchors = [...html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map(m => {
      let href = new URL(m[1].replace(/&amp;/g, '&'), page).href;
      return { was: href, get href() { return href; }, set href(v) { href = v; }, get origin() { return new URL(href).origin; }, get pathname() { return new URL(href).pathname; } };
    });
    runInNewContext(read('price/ref.js'), { URL, URLSearchParams, location: { search, origin: 'https://beilingagency.com', href: page + search }, document: { querySelectorAll: () => anchors } });
    return anchors;
  };
  for (const a of visit('?ref=canton-ask')) {
    if (a.origin !== 'https://beilingagency.com' || !/^\/(?:price|learn|local|mortgage-protection|income-protection|final-expenses|policy-review|how-it-works|tools|meet-matt|faqs)(?:\/|$)/.test(a.pathname)) { assert.equal(a.href, a.was); continue; }
    assert.equal(new URL(a.href).searchParams.get('ref'), 'canton-ask');
    assert.equal(new URL(a.href).hash, new URL(a.was).hash);
  }
  for (const a of visit('')) assert.equal(a.href, a.was);
});

for (const f of articles) test(f + ': a price link inside the guide, before the closing quote block', () => {
  const body = main(read(f)), end = body.indexOf('<section class="ask"');
  assert.ok(end > 0);
  const inside = priceLinks(f, body.slice(0, end));
  assert.ok(inside.length >= 1 && inside.length <= 2, inside.length + ' links inside the guide');
});
