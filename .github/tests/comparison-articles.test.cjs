// Guards the side-by-side comparison articles. Run: node --test .github/tests/comparison-articles.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync, existsSync, statSync } = require('node:fs'), { join, posix } = require('node:path');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const HOST = 'https://beilingagency.com/', HUB = 'articles/index.html', MODEL = 'articles/ohio-mortgage-protection-final-expense/index.html';
const pageOf = s => `articles/${s}/index.html`, urlOf = s => `${HOST}articles/${s}/`;
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
const graph = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
const part = (html, re) => { const m = html.match(re); assert.ok(m, 'missing ' + re); return m[0]; };

// columns: the table's two headings. states: the state pages it links to. says: facts that must stay in the visible article.
const ARTICLES = {
  'mortgage-protection-vs-pmi': { columns: ['Mortgage protection', 'PMI'], states: ['ohio', 'georgia', 'texas'],
    says: ["PMI doesn't pay off the house or send your family a check", 'balance reaches 80% of the home\'s original value', 'scheduled to reach 78% of the original value', 'The rules are different for FHA and VA loans'] },
  'mortgage-protection-vs-term-life': { columns: ['Mortgage protection', 'Traditional term life'], states: ['north-carolina', 'tennessee', 'wisconsin'],
    says: ["Don't cancel old coverage until the new policy is approved, delivered and in force", 'at least 10 days after a new life policy is delivered, or at least 20 if it replaces one', 'a replacement policy comes with 20', '30 days on a replacement'] },
  'final-expense-vs-prepaid-funeral': { columns: ['Final expense insurance', 'Prepaid funeral plan'], states: ['kentucky', 'michigan', 'south-carolina'],
    says: ['some state laws offer little or no effective protection', 'pay less than the full amount if you die of an illness in the first two years or so', 'state Medicaid office or an elder law attorney', '10 days, or 31 if you bought it straight from a direct-response insurer'] },
  'life-insurance-diabetes-high-blood-pressure': { columns: ['Answers health questions', 'Asks no health questions'], states: ['indiana', 'wisconsin', 'ohio'],
    says: ["Don't stop or change a medication to look better on an application", "Please don't text or email health details to us", 'only an insurer can approve you', 'Usually about two years for a death from illness'] },
  'return-of-premium-vs-level-term': { columns: ['Return of premium', 'Level term'], states: ['georgia', 'michigan', 'texas'],
    says: ["The refund isn't added to the death benefit", 'you may have paid the higher price and get little or nothing back', 'Ask for the refund schedule in writing', 'Ask a tax preparer'] }
};
const slugs = Object.keys(ARTICLES);

for (const s of slugs) {
  const html = read(pageOf(s)), g = graph(html), of = t => g.filter(n => n['@type'] === t), url = urlOf(s), want = ARTICLES[s];
  const title = html.match(/<title>(.*?)</)[1], desc = html.match(/name="description" content="(.*?)"/)[1];
  const main = part(html, /<main id="main">.*<\/main>/s), body = part(html, /<main id="main">.*?<section class="ask"/s);

  test(s + ': canonical, share tags and structured data agree', () => {
    assert.equal(html.match(/rel="canonical" href="(.*?)"/)[1], url); assert.ok(html.includes(`property="og:url" content="${url}"`));
    for (const k of ['og', 'twitter']) assert.ok(html.includes(`="${k}:title" content="${title}"`) && html.includes(`="${k}:description" content="${desc}"`), k);
    for (const type of ['InsuranceAgency', 'Person', 'WebSite', 'WebPage', 'Article', 'FAQPage']) assert.equal(of(type).length, 1, type);
    const [article] = of('Article'), [page] = of('WebPage'), [faq] = of('FAQPage');
    assert.deepEqual([article['@id'], page['@id'], faq['@id']], ['#article', '#page', '#faq'].map(x => url + x));
    assert.equal(plain(article.headline), plain(html.match(/<h1>(.*?)<\/h1>/)[1])); assert.ok(article.headline.length <= 110);
    assert.deepEqual([page.name, page.description, article.description], [title, desc, desc]);
    assert.equal(article.author['@id'], of('Person')[0]['@id']); assert.equal(article.publisher['@id'], of('InsuranceAgency')[0]['@id']);
    assert.equal(article.mainEntityOfPage['@id'], page['@id']); assert.equal(article.image, html.match(/og:image" content="(.*?)"/)[1]);
    for (const d of [article.datePublished, article.dateModified, page.dateModified]) assert.match(d, /^\d{4}-\d\d-\d\d$/);
    const crumbs = page.breadcrumb.itemListElement; assert.deepEqual(crumbs.map(c => c.position), [1, 2, 3]); assert.deepEqual(crumbs.map(c => c.item), [HOST, HOST + 'articles/', url]);
    assert.equal(of('Person')[0].identifier.value, '20440165'); assert.equal(of('InsuranceAgency')[0].identifier.value, '20440165');
    assert.ok(!JSON.stringify(g).includes('ohio-mortgage-protection-final-expense'), 'left over from the page it was copied from');
  });

  test(s + ': four questions, and the data matches the page word for word', () => {
    const shown = [...html.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g)].map(m => [plain(m[1]), plain(m[2])]);
    assert.equal(shown.length, 4); assert.equal((html.match(/<details/g) || []).length, 4); assert.equal(new Set(shown.map(q => q[0])).size, 4);
    assert.deepEqual(of('FAQPage')[0].mainEntity.map(q => { assert.equal(q['@type'], 'Question'); assert.equal(q.acceptedAnswer['@type'], 'Answer'); return [plain(q.name), plain(q.acceptedAnswer.text)]; }), shown);
    for (const [q, a] of shown) { assert.ok(q.endsWith('?'), q); assert.ok(a.length >= 60, q); }
  });

  test(s + ': one complete comparison table that a screen reader can follow', () => {
    const tables = [...body.matchAll(/<table class="pair" role="table" aria-label="[^"]+">(.*?)<\/table>/gs)]; assert.equal(tables.length, 1); assert.equal(html.split('<table').length, 2);
    assert.deepEqual([...tables[0][1].matchAll(/<th role="columnheader" scope="col">(.*?)<\/th>/g)].map(m => m[1]), want.columns);
    const rows = [...tables[0][1].match(/<tbody.*<\/tbody>/s)[0].matchAll(/<tr role="row">(.*?)<\/tr>/g)]; assert.ok(rows.length >= 6);
    for (const [, row] of rows) {
      assert.equal((row.match(/<th role="rowheader" scope="row">[^<]+<\/th>/g) || []).length, 1, row);
      const cells = [...row.matchAll(/<td role="cell">([^<]+)<\/td>/g)].map(m => m[1].trim()); assert.equal(cells.length, 2, row); assert.ok(cells.every(Boolean), row);
    }
  });

  test(s + ': facts, tone and no price or approval promises', () => {
    const words = plain(body); for (const line of want.says) assert.ok(words.includes(line), line);
    const count = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length; assert.ok(count >= 700 && count <= 1200, count + ' words');
    const all = plain(main) + ' ' + title + ' ' + desc + ' ' + JSON.stringify(of('FAQPage'));
    assert.doesNotMatch(all, /\$\s?\d/, 'prices live on the price page');
    assert.doesNotMatch(all, /cheapest|lowest (?:price|rate|cost)|#\s?1\b|number one|\bbest (?:price|rate)|risk[- ]free|(?:rates?|prices?|approval|acceptance|coverage|savings) (?:is|are) guaranteed|guaranteed (?:approval|acceptance|rates?|prices?|savings|lowest)|everyone (?:is approved|qualifies)|guaranty association/i);
    assert.doesNotMatch(all, /mutual of omaha|transamerica|americo|foresters|corebridge|aflac|prudential|banner life|state farm|globe life|colonial penn/i, 'no insurer is named, so none is promised');
    assert.doesNotMatch(words, /[[\]*`]|NEEDS CHECK|TODO|lorem/);
  });

  test(s + ': license, independent broker and disclosure', () => {
    assert.match(html, /<\/h1>\n<p class="ba-trust">Licensed in 10 states · NPN 20440165/);
    const model = plain(part(read(MODEL), /<h2 id="disclosure">.*?<\/section>/s)).replace(/^Disclosure\s*/, '');
    const own = plain(part(html, /<h2 id="disclosure">.*?<\/section>/s)).replace(/^Disclosure\s*/, '');
    assert.equal(own, 'Matt Beiling is a licensed independent life insurance broker, NPN 20440165. ' + model); assert.match(model, /Nothing here guarantees approval, a price or savings\./);
  });

  test(s + ': header, footer and styles are the same as the state articles', () => {
    const model = read(MODEL);
    for (const re of [/<header class="site top">.*?<\/header>/s, /<footer>.*<\/footer>/s, /<div class="ba-steps">.*?<\/div>/s, /<p class="who">.*?<\/p>/s, /<div class="bar" inert>.*?<\/div>/s, /<meta http-equiv="Content-Security-Policy".*?>/, /<meta name="theme-color".*?<script defer src="\.\.\/\.\.\/site\.js[^>]*><\/script>/s])
      assert.equal(part(html, re), part(model, re), String(re));
    assert.doesNotMatch(html, /\sstyle="|<style/);
  });

  test(s + ': links to the estimator, price, quotes, states and hub, and every one opens a real file', () => {
    for (const link of ['../', '../../estimator/', '../../price/', '../../mortgage-quote/', '../../final-expense-quote/', ...want.states.map(x => `../../states/${x}/`)]) assert.ok(body.includes(`href="${link}"`), link);
    for (const [, raw] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      if (/^(?:https:|tel:|sms:|mailto:|#)/.test(raw)) continue;
      let p = posix.join(posix.dirname(pageOf(s)), raw.split(/[?#]/)[0]); if (p.endsWith('/') || p === '.') p = posix.join(p, 'index.html');
      assert.ok(!p.startsWith('..') && existsSync(join(root, p)) && statSync(join(root, p)).isFile(), 'missing ' + raw);
    }
    assert.doesNotMatch(html, /<a\b[^>]*>(?:(?!<\/a>).)*<a\b/s, 'a link inside a link');
  });
}

test('titles, descriptions and headlines are unique across the five', () => {
  for (const re of [/<title>(.*?)</, /name="description" content="(.*?)"/, /<h1>(.*?)<\/h1>/]) assert.equal(new Set(slugs.map(s => read(pageOf(s)).match(re)[1])).size, slugs.length, String(re));
});

test('the hub lists all five on the page and in its data', () => {
  const hub = read(HUB), shown = part(hub, /<section class="sec full" id="compare">.*?<\/section>/s);
  assert.deepEqual([...shown.matchAll(/<a href="([^"]+)\/"><b>[^<]+<\/b><span>[^<]+<\/span><\/a>/g)].map(m => m[1]), slugs);
  const list = graph(hub).find(n => n['@id'] === HOST + 'articles/#comparisons').itemListElement;
  assert.deepEqual(list.map(i => i.url), slugs.map(urlOf)); assert.deepEqual(list.map(i => i.position), [1, 2, 3, 4, 5]);
});

test('both sitemaps list each article once', () => {
  const xml = read('sitemap.xml'), txt = read('sitemap.txt').trim().split('\n');
  for (const s of slugs) { assert.match(xml, new RegExp(`<url><loc>${urlOf(s)}</loc><lastmod>\\d{4}-\\d\\d-\\d\\d</lastmod></url>`)); assert.equal(xml.split(`<loc>${urlOf(s)}</loc>`).length, 2, s); assert.equal(txt.filter(u => u === urlOf(s)).length, 1, s); }
});

test('home header and hero keep every price path and the call links', () => {
  const { part, words, links } = require('./home-guard.cjs');
  const CAL = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ2n1hwwm4mWhf7whaZnfbpcGF3cYUKf08p1NcJvCdDRt2KWlV45FBESVoDs8M8b5Y09usIkGmfC?gv=true';
  assert.deepEqual(links(part(/<header class="top f-head">[^]*?<\/header>/g)),
    ['./', 'mortgage-protection/', 'income-protection/', 'final-expenses/', 'policy-review/', 'price/', 'how-it-works/', 'tools/', 'meet-matt/', 'faqs/', 'tel:+14704703871', CAL]);
  const hero = part(/<section class="f-hero"[^]*?<\/section>/g);
  assert.deepEqual(links(hero), ['price/', CAL, '#explore', 'tel:+14704703871']);
  assert.match(words(hero), /^Life insurance for families Protect the life you've built\. Help your family keep their home/);
  assert.match(words(hero), /Get my price in 30 seconds Talk to Matt Explore what to protect · Call 470-470-3871 From Matt Beiling, a licensed agent in Medina, Ohio\. A few taps\. No phone number or email\./);
  // The three quick answers to the first price question now sit under "The house payment doesn't stop if you do".
  assert.deepEqual(links(part(/<nav class="h-for"[^]*?<\/nav>/g)), ['price/#pay', 'price/#loan', 'price/#other']);
});
