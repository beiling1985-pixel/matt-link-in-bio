// Guards the dedicated county pages. Run: node --test .github/tests/dedicated-county-pages.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join, posix } = require('node:path');
const root = join(__dirname, '../..');
const read = f => readFileSync(join(root, f), 'utf8');
const DISCLAIMER = 'Based on public county property transfer records; figures are sale prices, not loan balances.';
const words = s => s.replace(/<script\b.*?<\/script>/gs, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/[‘’]/g, "'").replace(/\s+/g, ' ');
const usd = n => '$' + n.toLocaleString('en-US');

// The verified figures: sales of $50,000 and up matched to individual buyers. ZIP rows are [ZIP, sales, median].
const counties = [
  { slug: 'stark-county-oh', county: 'Stark County', state: 'Ohio', city: 'akron-oh', sales: 258, median: 223300, p25: 160000, p75: 308000,
    first: 'November 30, 2026', last: 'December 24, 2026', zips: [['44646', 33, 242000], ['44601', 25, 180000], ['44720', 24, 325000]] },
  { slug: 'hamilton-county-oh', county: 'Hamilton County', state: 'Ohio', city: 'cincinnati-oh', sales: 168, median: 297000, p25: 222600, p75: 435000,
    first: 'November 30, 2026', last: 'December 16, 2026', zips: [['45212', 14, 260000], ['45236', 11, 305000], ['45209', 9, 432000]] },
  { slug: 'rutherford-county-tn', county: 'Rutherford County', state: 'Tennessee', city: 'nashville-tn', sales: 154, median: 407500, p25: 319900, p75: 546700,
    first: 'November 27, 2026', last: 'December 18, 2026', zips: [['37128', 30, 423000], ['37129', 28, 482000], ['37167', 26, 352000]] },
  { slug: 'licking-county-oh', county: 'Licking County', state: 'Ohio', city: 'columbus-oh', sales: 108, median: 317400, p25: 230000, p75: 416300,
    first: 'November 30, 2026', last: 'December 23, 2026', zips: [['43055', 41, 233000], ['43062', 19, 370000], ['43023', 12, 433000]] },
  { slug: 'montgomery-county-oh', county: 'Montgomery County', state: 'Ohio', city: 'cincinnati-oh', sales: 79, median: 245000, p25: 180100, p75: 385000,
    first: 'November 30, 2026', last: 'December 18, 2026', zips: [['45458', 9, 465000], ['45424', 8, 260000], ['45429', 8, 337000]] },
  { slug: 'lucas-county-oh', county: 'Lucas County', state: 'Ohio', city: 'detroit-mi', sales: 117, median: 189000, p25: 124000, p75: 265000,
    first: 'November 30, 2026', last: 'December 14, 2026', zips: [['43613', 14, 175000], ['43560', 13, 352000], ['43615', 11, 230000]] },
  // The source covers the City of Cleveland only, so the figures are labeled for the city and drawn on a lower scale.
  { slug: 'cleveland-cuyahoga-county-oh', county: 'Cuyahoga County', group: 'City of Cleveland', area: 'city', scale: [50000, 250000], state: 'Ohio', city: 'cleveland-oh', sales: 126, median: 155000, p25: 91800, p75: 202500,
    first: 'November 30, 2026', last: 'December 18, 2026', zips: [['44111', 23, 160000], ['44102', 16, 176000], ['44109', 16, 174000]] },
];

for (const c of counties) {
  const file = `local/${c.slug}/index.html`, url = `https://beilingagency.com/local/${c.slug}/`, state = `states/${c.state.toLowerCase()}/`;
  const html = existsSync(join(root, file)) ? read(file) : '';
  const main = html.match(/<main\b.*<\/main>/s)?.[0] ?? '', footer = html.match(/<footer>.*<\/footer>/s)?.[0] ?? '';
  const meta = key => html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`))?.[1];
  const graph = () => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];

  test(c.slug + ': page structure is sound and its files exist', () => {
    assert.match(html, /^<!doctype html>\s*<html lang="en-US">/i);
    for (const tag of ['head', 'body', 'main', 'h1', 'title', 'footer']) {
      assert.equal(html.match(new RegExp(`<${tag}\\b`, 'g'))?.length, 1, tag);
      assert.equal(html.split(`</${tag}>`).length, 2, tag);
    }
    // Every element that opens also closes, in order.
    const open = [], alone = /^(?:meta|link|img|br|hr|input|path|circle)$/;
    for (const [tag, close, name] of html.replace(/<script\b.*?<\/script>/gs, '').matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/g)) {
      if (close) assert.equal(open.pop(), name, 'unexpected ' + tag);
      else if (!alone.test(name)) open.push(name);
    }
    assert.deepEqual(open, []);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, 'ids are unique');
    for (const [, ref] of html.matchAll(/\s(?:href|src)="(\.\.\/[^"#?]*)/g)) {
      const target = posix.join('local', c.slug, ref);
      assert.ok(existsSync(join(root, target, target.endsWith('/') || ref.endsWith('..') ? 'index.html' : '')), ref);
    }
    assert.match(html, /<link rel="stylesheet" href="\.\.\/county-page\.css">/);
    assert.doesNotMatch(html, /fonts\.(?:googleapis|gstatic)\.com/);
  });

  test(c.slug + ': canonical, share tags and structured data', () => {
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
    assert.equal(meta('og:url'), url);
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(title.includes(c.group ?? c.county));
    for (const k of ['og', 'twitter']) {
      assert.equal(meta(k + ':title'), title);
      assert.equal(meta(k + ':description'), meta('description'));
      const image = meta(k + ':image');
      assert.ok(image.startsWith('https://beilingagency.com/') && existsSync(join(root, new URL(image).pathname)), image);
    }
    assert.equal(meta('twitter:card'), 'summary_large_image');
    const data = graph(), type = t => data.find(n => n['@type'] === t);
    assert.deepEqual(type('InsuranceAgency').areaServed, { '@type': 'AdministrativeArea', name: c.county, containedInPlace: { '@type': 'State', name: c.state } });
    const crumbs = type('WebPage').breadcrumb;
    assert.equal(crumbs['@type'], 'BreadcrumbList');
    assert.deepEqual(crumbs.itemListElement.map(i => i.item), ['https://beilingagency.com/', 'https://beilingagency.com/states/', 'https://beilingagency.com/' + state, url]);
    const shown = [...main.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p>/gs)].map(m => [words(m[1]), words(m[2])]);
    assert.ok(shown.length >= 3);
    assert.deepEqual(type('FAQPage').mainEntity.map(q => [words(q.name), words(q.acceptedAnswer.text)]), shown, 'FAQ data matches the visible questions');
  });

  test(c.slug + ': verified figures and dates', () => {
    const sheet = words(main.match(/<div class="cty-sheet">.*?<\/dl>/s)[0]);
    for (const figure of [`Median sale price ${usd(c.median)}`, `Middle half of sales ${usd(c.p25)} to ${usd(c.p75)}`,
      `Sales reviewed ${c.sales} home sales to individual buyers`, `Closing dates ${c.first} to ${c.last}`]) assert.ok(sheet.includes(figure), figure);
    const ledger = main.match(/<table class="cty-ledger">.*?<\/table>/s)[0];
    const rows = [...ledger.matchAll(/<tr><th scope="row"><b>(.*?)<\/b>.*?<td class="n">(.*?)<\/td><td class="n">(.*?)<\/td>/g)].map(m => m.slice(1));
    assert.deepEqual(rows, [[c.group ?? c.county, String(c.sales), usd(c.median)], ...c.zips.map(([zip, n, price]) => [zip, String(n), usd(price)])]);
    // The drawing uses the same numbers, on a $100,000 to $600,000 scale unless the page sets its own.
    const [low, high] = c.scale ?? [100000, 600000], at = n => ((n - low) / (high - low) * 100).toFixed(2) + '%';
    const ticks = [...ledger.matchAll(/<span style="left:([\d.]+)%?">\$(\d+)K<\/span>/g)].map(m => [Number(m[1]), Number(m[2]) * 1000]);
    assert.equal(ticks.length, 3);
    for (const [left, value] of ticks) assert.equal(left, (value - low) / (high - low) * 100, 'axis label ' + value);
    assert.deepEqual([...ledger.matchAll(/class="cty-dot" style="left:([^"]+)"/g)].map(m => m[1]), [c.median, ...c.zips.map(z => z[2])].map(at));
    for (const [, l, r] of ledger.matchAll(/class="cty-band" style="left:([\d.]+%);right:([\d.]+%)"/g)) assert.deepEqual([l, r], [at(c.p25), (100 - parseFloat(at(c.p75))).toFixed(2) + '%']);
    // The loan examples are plain arithmetic on the median.
    const loans = [...main.matchAll(/<th scope="row">(\d+)% down<\/th><td class="n">(.*?)<\/td><td class="n">(.*?)<\/td>/g)].map(m => m.slice(1));
    assert.deepEqual(loans, [5, 10, 20].map(p => [String(p), usd(c.median * p / 100), usd(c.median * (100 - p) / 100)]));
    // No other county's figures were left behind by copying a page.
    for (const o of counties) if (o !== c) for (const n of [usd(o.median), ...o.zips.map(z => z[0])]) assert.ok(!html.includes(n), n);
  });

  test(c.slug + ': disclaimer and scope', () => {
    assert.ok(main.includes(DISCLAIMER));
    const copy = words(main);
    assert.ok(copy.includes(`Counts are filtered sales of $50,000 or more matched to individual buyers, with closing dates from ${c.first} to ${c.last}.`));
    assert.ok(copy.includes('not every sale in the ' + (c.area ?? 'county')));
    assert.doesNotMatch(html, /all closings/i);
  });

  test(c.slug + ': no personal details, source links or invented praise', () => {
    assert.doesNotMatch(words(html), /\b\d{1,6}\s+(?:[NSEW]\.?\s+)?(?:[A-Z][a-z]+\s+){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Court|Ct|Boulevard|Blvd|Way|Circle|Cir|Place|Pl)\b/);
    assert.doesNotMatch(html, /streetAddress|buyer[\s_-]*name|owner[\s_-]*name|\bowners?:|grantee|grantor|parcel/i);
    assert.doesNotMatch(html, /\.gov\b|\.oh\.us|auditor|assessor|recorder|<!--/i);
    const hosts = new Set([...html.matchAll(/<a\b[^>]*\shref="https?:\/\/([^/"]+)/g)].map(m => m[1]));
    assert.deepEqual([...hosts].sort(), ['calendar.google.com', 'icl-careers.framer.website']);
    assert.doesNotMatch(html, /aggregateRating|reviewRating|"Review"|testimonial|[★⭐]|\b(?:five|5)[- ]star|<blockquote|out of 5\b/i);
  });

  test(c.slug + ': quote links, footer disclosures and cross-links', () => {
    for (const to of ['price/', 'mortgage-quote/', state, `local/${c.city}/`]) assert.ok(main.includes(`href="../../${to}"`), to);
    const small = words(footer);
    for (const line of ['Matthew Beiling, licensed insurance agent, national producer number 20440165', '(470) 470-3871', 'matt@beilingagency.com',
      'Licensed in OH, GA, NC, SC, TN, KY, IN, MI, WI and TX.', 'not an offer of insurance', "isn't connected to your mortgage lender or any government agency"]) assert.ok(small.includes(line), line);
    assert.equal(read('sitemap.xml').split(`<loc>${url}</loc>`).length, 2);
    assert.equal(read('sitemap.txt').split('\n').filter(l => l === url).length, 1);
    assert.ok(read(state + 'index.html').includes(`href="../../local/${c.slug}/"`));
    const city = read(`local/${c.city}/index.html`);
    assert.ok(city.includes(`href="../${c.slug}/"`));
    assert.ok(!(city.match(/<section class="sec county-snapshot".*?<\/section>/s)?.[0] ?? '').includes(c.slug), 'the link sits outside the snapshot');
  });
}

test('the Cleveland page says its figures are for the city only', () => {
  const html = read('local/cleveland-cuyahoga-county-oh/index.html'), copy = words(html.match(/<main\b.*<\/main>/s)[0]);
  assert.ok(html.match(/name="description" content="([^"]*)"/)[1].includes('City of Cleveland only'));
  assert.ok(words(html.match(/<div class="cty-sheet">.*?<\/div>\n<\/section>/s)[0]).includes('City of Cleveland only, not all of Cuyahoga County.'));
  assert.ok(copy.includes('Our source for Cuyahoga County covers the City of Cleveland only.'));
  assert.doesNotMatch(copy, /County median|county sales|every sale in the county|home sales in Cuyahoga County/i);
});

test('the new Ohio pages keep term for the full loan and whole life for one to three years of payments', () => {
  for (const slug of ['licking-county-oh', 'montgomery-county-oh', 'lucas-county-oh', 'cleveland-cuyahoga-county-oh']) {
    const amount = words(read(`local/${slug}/index.html`).match(/<section class="cty-sec cty-stone" id="amount">.*?<\/section>/s)[0]);
    assert.match(amount, /Term life can (?:be set to |be sized to )?pay off the full mortgage/, slug);
    assert.match(amount, /whole life (?:policy )?(?:that covers|can cover) one to three years of (?:house )?payments/i, slug);
  }
});
