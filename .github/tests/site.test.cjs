// Guards every public page. Run: node --test .github/tests/site.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync, existsSync, readdirSync, statSync } = require('node:fs');
const { join, posix } = require('node:path');
const { runInNewContext, createContext, runInContext } = require('node:vm');
const root = join(__dirname, '../..'), path = f => join(root, f), read = f => readFileSync(path(f), 'utf8');
const HOST = 'https://beilingagency.com/', PHONE = '+14704703871';
const HOME_LIBRARIES = ['gsap@3.12.7/dist/gsap', 'gsap@3.12.7/dist/ScrollTrigger', 'lenis@1.1.20/dist/lenis'].map(p => `https://cdn.jsdelivr.net/npm/${p}.min.js`);
// The family-brand pages each live in their own folder.
const FAMILY = ['mortgage-protection', 'income-protection', 'final-expenses', 'policy-review', 'how-it-works', 'tools', 'meet-matt', 'faqs'];
const files = [...readdirSync(root), ...readdirSync(path('learn')).map(f => 'learn/' + f), 'price/index.html',
  ...['states', 'local', 'estimator', 'articles', 'privacy', 'sms-terms', 'text-us', 'mortgage-quote', 'final-expense-quote', ...FAMILY].flatMap(d => readdirSync(path(d), { recursive: true }).map(f => posix.join(d, f.replaceAll('\\', '/'))))].filter(f => f.endsWith('.html'));
const isPublic = f => read(f).includes('class="fx"');                       // the shared design
const pages = files.filter(isPublic), indexed = pages.filter(f => !/name="robots" content="noindex/.test(read(f)));
const urlOf = f => HOST + f.replace(/(^|\/)index\.html$/, '$1');
const attr = (html, re) => html.match(re)?.[1];
const decode = s => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
const text = s => decode(s.replace(/<[^>]+>/g, '')).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();
const graph = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];

test('the whole site wears the shared design, with nothing left from the old one', () => {
  assert.ok(pages.length >= 27);
  for (const f of pages) {
    const html = read(f);
    assert.match(html, /href="(?:\.\.\/){0,2}site\.css(?:\?v=\d+)?"/, f);
    assert.ok(html.slice(html.indexOf('<footer>')).includes('Matthew Beiling, licensed insurance agent, national producer number 20440165'), f + ' needs his full licensed name; Texas requires it on ads');
    const small = text(html.slice(html.indexOf('<footer>')));                 // the small print that protects him
    for (const line of ['offer of insurance', "isn't connected to your mortgage lender or any government agency", 'Policies have exclusions and limits', 'the policy controls', 'approval']) assert.ok(small.includes(line), f + ' footer is missing: ' + line);
    assert.doesNotMatch(html, /beiling\.css|homeowners\.(?:css|js)|horizon\.css|agency-fx|learn\.css|<em>|class="eyebrow"/, f);
    if (f !== 'index.html') assert.doesNotMatch(html, /fonts\.googleapis/, f);   // only the home page has its own typefaces
  }
});

for (const f of indexed) test(f + ': titles, one headline, structured data and links', () => {
  const html = read(f), url = urlOf(f), title = decode(attr(html, /<title>(.*?)<\/title>/)), desc = decode(attr(html, /name="description" content="([^"]*)"/));
  assert.ok(title.length >= 30 && title.length <= 72, 'title ' + title.length); assert.ok(desc.length >= 80 && desc.length <= 170, 'description ' + desc.length);
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
  assert.equal(attr(html, /rel="canonical" href="([^"]*)"/), url);
  const share = attr(html, /property="og:image" content="([^"]*)"/); assert.ok(share.startsWith(HOST) && existsSync(path(share.slice(HOST.length))), share);
  const g = graph(html), of = t => g.find(n => n['@type'] === t);
  assert.equal(of('InsuranceAgency').telephone, PHONE); assert.equal(of('InsuranceAgency').employee['@id'], of('Person')['@id']);
  assert.equal(of('WebPage').url, url); if (url !== HOST) assert.equal(of('WebPage').breadcrumb.itemListElement.at(-1).item, url);
  const asked = [...html.matchAll(/<details><summary>(.*?)<\/summary>(.*?)<\/details>/gs)].map(m => [text(m[1]), text(m[2])]);
  assert.deepEqual((of('FAQPage')?.mainEntity || []).map(q => [text(q.name), text(q.acceptedAnswer.text)]), asked);
  if (/^(?:learn|articles)\//.test(f) && !['learn/index.html', 'articles/index.html'].includes(f)) {
    assert.ok(of('Article').author && of('Article').dateModified);
    assert.doesNotMatch(html, /\$\d[\d,]*(\s*–\s*\$\d+)? a month|cheapest|#1\b|guaranteed approval/i, 'Articles carry no prices or promises.');
  }
});

test('every link, picture and jump target on the site exists', () => {
  for (const f of pages) {
    const html = read(f), base = f === 'price/index.html' ? '' : posix.dirname(f) + '/';
    for (const [, raw] of html.matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)) {
      if (/^(https?:|tel:|sms:|mailto:|data:)/.test(raw)) { if (/^http:/.test(raw)) assert.fail(raw); continue; }
      let [p, hash] = raw.split('#'); p = p.split('?')[0];
      p = p ? posix.normalize(base + p).replace(/^\.\//, '') : f; if (!p || p === '.') p = 'index.html'; if (p.endsWith('/')) p += 'index.html';
      assert.ok(existsSync(path(p)) && statSync(path(p)).isFile(), f + ' links to missing ' + raw);
      if (hash && !(p === 'price/index.html' && ['pay', 'loan', 'other', 'final', 'family'].includes(hash)) && !/^months-\d+$/.test(hash)) assert.ok(read(p).includes(`id="${hash}"`), f + ' jumps to missing ' + raw);
    }
  }
});

test('the sitemaps list every indexed page and nothing else', () => {
  const listed = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual([...listed].sort(), indexed.map(urlOf).sort()); assert.deepEqual(read('sitemap.txt').trim().split('\n'), listed);
  assert.match(read('robots.txt'), /User-agent: \*\s+Allow: \//); assert.match(read('robots.txt'), /Sitemap: https:\/\/beilingagency\.com\/sitemap\.xml/);
  const key = read('.github/workflows/indexnow.yml').match(/KEY: (\S+)/)[1]; assert.equal(read(key + '.txt').trim(), key);
});

test('printed prices always match the price tool', () => {
  const c = createContext({}); runInContext(read('price/quote.js') + ';globalThis.P=PRICE', c);
  const span = r => '$' + r[0].toLocaleString('en-US') + '–$' + r[1].toLocaleString('en-US'); let seen = 0;
  for (const f of pages) for (const [, kind, body] of read(f).matchAll(/<table class="costs" data-costs="(\w+)">(.*?)<\/table>/gs)) for (const [, age, cells] of body.matchAll(/<th scope="row">(\d+)<\/th>(.*?)<\/tr>/gs)) {
    const q = c.P.quote({ age: Number(age), sex: '', tobacco: 'N', health: 'good', payment: 1600, owed: 200000, years: 20 });
    const want = kind === 'home' ? [q.pay[0], ...(q.loan.length ? [q.loan[0], q.loan[2]] : [])] : q[kind];
    assert.deepEqual([...cells.matchAll(/<td>(\$.*?)<\/td>/g)].map(m => m[1]), [...want].map(x => span(x.range)), f + ' ' + kind + ' ' + age); seen++;
  }
  assert.ok(seen >= 40);
});

test('texts go to the right number and never carry private details', () => {
  for (const f of pages) {
    const html = read(f);
    for (const [, href] of html.matchAll(/href="((?:sms|tel):[^"]+)"/g)) assert.ok(href.startsWith('sms:' + PHONE + '?body=') || href === 'tel:' + PHONE, f + ' ' + href);
    for (const [, body] of html.matchAll(/href="sms:[^"?]+\?body=([^"]+)"/g)) assert.doesNotMatch(decodeURIComponent(body), /\$|\d|diabet|cancer|SSN/i, f);
    assert.match(html, /including an AI assistant, may respond\. Message and data rates may apply\. Reply STOP to opt out/, f);
  }
});

test('only the dedicated submit script may transmit form entries', () => {
  for (const f of pages) {
    const html = read(f), csp = attr(html, /Content-Security-Policy" content="([^"]*)"/); assert.match(csp, /form-action 'none'/, f); assert.match(csp, /object-src 'none'/, f);
    // The home page may load three pinned motion libraries, and only with a checksum. Every other script on the site is our own.
    for (const [tag, src] of html.matchAll(/<script[^>]*\ssrc="([^"]+)"[^>]*>/g)) {
      if (f === 'index.html' && HOME_LIBRARIES.includes(src)) { assert.match(tag, / integrity="sha384-[\w+/]{64}" crossorigin="anonymous"/, src); continue; }
      assert.doesNotMatch(src, /^(https?:)?\/\//, f);
    }
    assert.doesNotMatch(html, /<script(?![^>]*(src=|ld\+json))/, f + ' has an inline script');
  }
  const find = read('find.js');
  assert.doesNotMatch(find, /fetch\(|sendBeacon|XMLHttpRequest|localStorage/);
  assert.deepEqual(find.match(/sessionStorage[^,)]*/g), ["sessionStorage.getItem('ba:attr:v1'", "sessionStorage.setItem('ba:attr:v1'"]);
  for (const js of ['site.js', 'home-motion.js', 'family-kit.js', 'family-cover.js', 'home-payment-planner.js', 'price/page.js', 'price/house.js', 'estimator/estimator.js', 'text-us/text-us.js', 'quote-request.js']) assert.doesNotMatch(read(js), /fetch\(|sendBeacon|XMLHttpRequest|localStorage|sessionStorage/, js);
  assert.match(read('index.html'), /google-site-verification/);
});

function visit({ choice, id = 'demo123', gpc = false, search = '', hash = '', blocked = false } = {}) {
  const scripts = [], controls = [];
  const location = { search, hash, reload() { this.reloaded = true; } };
  const element = tag => ({
    tag, setAttribute() {}, focus() {}, querySelector() { return this; },
    addEventListener(type, fn) { this[type] = fn; }
  });
  const context = {
    CLARITY_ID: id, location, URLSearchParams, navigator: { globalPrivacyControl: gpc },
    localStorage: {
      getItem() { if (blocked) throw new Error('No storage'); return choice; },
      setItem(key, value) { if (blocked) throw new Error('No storage'); choice = value; }
    },
    document: {
      createElement: element,
      querySelector: sel => sel === 'footer' ? { before(...nodes) { controls.push(...nodes); } } : null,
      head: { appendChild(node) { assert.equal(node.tag, 'script'); scripts.push(node.src); } }
    },
    addEventListener() {}
  };
  context.window = context;
  runInNewContext(read('agency-privacy.js'), context, { filename: 'agency-privacy.js', timeout: 1000 });
  return {
    scripts, location, controls, choice: () => choice,
    events: () => Array.from(context.clarity?.q || [], args => JSON.parse(JSON.stringify([...args]))),
    click(pref) { controls[0].click({ target: { closest: () => ({ dataset: { pref } }) } }); }
  };
}

test('analytics stays off without a valid project, for GPC and on private URLs', () => {
  for (const opts of [
    { id:'' }, { id:'invalid/id' }, { gpc:true }, { blocked:true },
    { choice:'deny' }, { choice:'unknown' }, { hash:'#private' },
    { search:'?utm_source=unknown' }, { search:'?utm_source=google&name=private' }
  ]) {
    const state = visit({ choice:'allow', ...opts });
    assert.deepEqual(state.scripts, [], JSON.stringify(opts));
    assert.deepEqual(state.events(), []);
  }
});

test('payoff math uses cents and clears stale or invalid results', () => {
  const amounts = [0, 1, 2, 3].map(() => ({ value: '', setAttribute() {}, labels: [{textContent: 'Amount'}] }));
  const fields = { 'item-20': {}, 'item-21': {} };
  const events = {};
  const pad = {
    querySelectorAll() { return amounts; },
    querySelector() { return { addEventListener() {} }; },
    addEventListener(key, cb) { events[key] = cb; }
  };
  runInNewContext(read('family-kit.js'), {
    document: { querySelector: () => null, getElementById: id => id === 'worksheet' ? pad : fields[id] || { addEventListener() {} } },
    window: { addEventListener() {} }
  });
  assert.equal(fields['item-21'].textContent, '—');
  amounts[0].value = '$240,000.03';
  amounts[1].value = '200000.01';
  amounts[3].value = '250.02';
  events.input();
  assert.equal(fields['item-21'].textContent, '$39,750.00');
  amounts[2].value = '40000';
  events.input();
  assert.equal(fields['item-21'].textContent, '$0.00');
  for (const invalid of ['1,00', '-20', '123.444', '1e4', '0000000000']) {
    amounts[2].value = invalid;
    events.input();
    assert.equal(fields['item-20'].textContent, '—');
    assert.equal(fields['item-21'].textContent, '—');
  }
});

test('metro pages link to their states, use the Medina agency and offer direct quotes', () => {
  const metros = indexed.filter(f => f.startsWith('local/'));
  assert.ok(metros.length >= 25);
  const states = new Set();
  for (const f of metros) {
    const html = read(f), data = graph(html);
    const agency = data.find(n => n['@type'] === 'InsuranceAgency');
    assert.equal(agency.address.addressLocality, 'Medina');
    assert.equal(agency.address.addressRegion, 'OH');
    // The county pages name a county; every other local page names a city.
    assert.equal(agency.areaServed['@type'], /-county-[a-z]{2}\//.test(f) ? 'AdministrativeArea' : 'City', f);
    assert.equal(data.find(n => n['@type'] === 'Person').identifier.value, '20440165');
    assert.doesNotMatch(html, /"aggregateRating"|"reviewRating"|NEEDS CHECK/i);
    const state = 'states/' + agency.areaServed.containedInPlace.name.toLowerCase().replaceAll(' ', '-') + '/';
    states.add(state);
    assert.ok(html.includes('href="../../' + state + '"'), f);
    assert.ok(read(state + 'index.html').includes('href="../../' + f.replace(/index\.html$/, '') + '"'), f);
    for (const contact of ['sms:', 'tel:']) assert.ok(html.includes('href="' + contact + PHONE), f);
  }
  assert.equal(states.size, 10);
});
