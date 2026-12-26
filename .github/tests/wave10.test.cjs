const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, statSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '../..');
const read = path => readFileSync(join(root, path), 'utf8');
const origin = 'https://beilingagency.com';
const xml = read('sitemap.xml');
const textMap = read('sitemap.txt').trim().split('\n');
const guides = [
  'annual-life-insurance-checkup-coverage-gap', 'burial-insurance-for-parents',
  'final-expense-insurance-for-diabetics', 'final-expense-insurance-seniors-70-to-85',
  'joint-life-insurance-vs-two-separate-policies', 'life-insurance-after-heart-attack-stents-bypass',
  'life-insurance-beneficiaries-funeral-home-assignments', 'life-insurance-self-employed-1099-business-owners',
  'life-insurance-smokers-vapers-chew-users', 'what-happens-if-you-miss-a-life-insurance-payment'
];
const metros = {
  ohio: ['akron-oh', 'cincinnati-oh', 'cleveland-oh', 'columbus-oh', 'medina-oh'],
  georgia: ['atlanta-ga', 'savannah-ga'],
  'north-carolina': ['charlotte-nc', 'raleigh-nc'],
  'south-carolina': ['charleston-sc', 'columbia-sc'],
  tennessee: ['knoxville-tn', 'nashville-tn'],
  kentucky: ['lexington-ky', 'louisville-ky'],
  indiana: ['indianapolis-in'],
  michigan: ['detroit-mi', 'grand-rapids-mi'],
  wisconsin: ['madison-wi', 'milwaukee-wi'],
  texas: ['austin-tx', 'dallas-tx', 'fort-worth-tx', 'houston-tx', 'san-antonio-tx']
};

function checkPage(path, hub) {
  test(path + ' has working routes, sitemap entries and linked schema', () => {
    const url = origin + path;
    const html = read(path + 'index.html');
    const guide = hub === '/articles/';
    const hubHtml = read(hub + 'index.html');
    assert.ok(hubHtml.includes('href="' + (guide ? path.slice(hub.length) : '../..' + path) + '"'));
    assert.equal(textMap.filter(loc => loc === url).length, 1);
    const entries = [...xml.matchAll(/<url><loc>(.*?)<\/loc><lastmod>(.*?)<\/lastmod><\/url>/g)]
      .filter(([,loc]) => loc === url);
    assert.equal(entries.length, 1);
    assert.equal(new Date(entries[0][2]).toISOString().slice(0,10), entries[0][2]);
    assert.deepEqual([...html.matchAll(/rel="canonical" href="([^"]+)"/g)].map(m => m[1]), [url]);
    assert.ok(html.includes('property="og:url" content="' + url + '"'));
    for (const [,ref] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      assert.ok(ref.trim());
      const target = new URL(ref, url);
      if (target.origin !== origin) continue;
      const file = target.pathname + (target.pathname.endsWith('/') ? 'index.html' : '');
      assert.ok(statSync(join(root, file)).isFile(), ref);
      if (target.hash) assert.ok(read(file).includes('id="' + decodeURIComponent(target.hash.slice(1)) + '"'), ref);
    }
    const nav = html.match(/<nav class="quote-options".*?<\/nav>/s)[0];
    for (const route of ['mortgage-quote/', 'final-expense-quote/', 'price/', ...(guide ? ['states/'] : [])])
      assert.ok(nav.includes('href="../../' + route + '"'), route);
    if (!guide) assert.ok(html.includes('<p class="crumbs"><a href="../..' + hub + '"'));
    for (const [script] of html.matchAll(/<script [^>]*src="[^"]+"[^>]*>/g)) assert.match(script, /\bdefer\b/);

    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
    assert.ok(blocks.length);
    const nodes = blocks.flatMap(([,json]) => {
      const data = JSON.parse(json);
      assert.equal(data['@context'], 'https://schema.org');
      return data['@graph'];
    });
    const ids = nodes.map(n => n['@id']);
    assert.ok(nodes.every(n => n['@type'] && n['@id']));
    assert.equal(new Set(ids).size, nodes.length);
    const page = nodes.find(n => n['@type'] === 'WebPage');
    assert.equal(page['@id'], url + '#page');
    assert.equal(page.breadcrumb.itemListElement.at(-2).item, origin + hub);
    const faq = nodes.find(n => n['@type'] === 'FAQPage');
    assert.equal(faq['@id'], url + '#faq');
    assert.ok(html.includes('id="faq"'));
    assert.equal(faq.isPartOf['@id'], page['@id']);
    assert.ok(faq.mainEntity.length && faq.mainEntity.every(q =>
      q['@type'] === 'Question' && q.name && q.acceptedAnswer['@type'] === 'Answer' && q.acceptedAnswer.text));
    if (guide) {
      assert.equal(nodes.find(n => n['@type'] === 'Article').mainEntityOfPage['@id'], page['@id']);
    } else {
      const service = page.mainEntity;
      assert.equal(service['@type'], 'Service');
      assert.equal(service.provider['@id'], nodes.find(n => n['@type'] === 'InsuranceAgency')['@id']);
      assert.equal(service.areaServed['@type'], 'City');
      assert.equal(service.areaServed.containedInPlace.name.toLowerCase().replaceAll(' ', '-'), hub.split('/')[2]);
      assert.equal(service.areaServed.name.toLowerCase().replaceAll(' ', '-'), path.split('/')[2].slice(0,-3));
    }
  });
}
for (const slug of guides) checkPage('/articles/' + slug + '/', '/articles/');
for (const [state, cities] of Object.entries(metros))
  for (const city of cities) checkPage('/local/' + city + '/', '/states/' + state + '/');
