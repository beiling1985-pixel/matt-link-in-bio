// Guards the state pages and the coverage estimator. Run: node --test .github/tests/states.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs'), { join } = require('node:path'), vm = require('node:vm');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const STATES = { ohio: 'Ohio', georgia: 'Georgia', 'north-carolina': 'North Carolina', 'south-carolina': 'South Carolina', tennessee: 'Tennessee', kentucky: 'Kentucky', indiana: 'Indiana', michigan: 'Michigan', wisconsin: 'Wisconsin', texas: 'Texas' };
const slugs = Object.keys(STATES), statePage = s => `states/${s}/index.html`, pages = ['states/index.html', 'estimator/index.html', ...slugs.map(statePage)];
const js = read('estimator/estimator.js'), context = vm.createContext({});
vm.runInContext(js + ';globalThis.E=ESTIMATOR', context);
const E = context.E, home = { goal: 'mortgage', amount: '$200,000', income: '', years: '3', extra: '', have: '' };

test('the hub links to all ten states, and each state links back and has its own page', () => {
  assert.deepEqual(readdirSync(join(root, 'states'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort(), [...slugs].sort());
  for (const s of slugs) {
    const html = read(statePage(s)); assert.ok(read('states/index.html').includes(`href="${s}/"`), s);
    for (const link of ['href="../"', 'href="../../price/"', 'href="../../policy-review.html"', 'href="../../mortgage-protection.html"', 'href="../../final-expense.html"', 'href="tel:+14704703871"']) assert.ok(html.includes(link), s + ' ' + link);
    assert.ok(html.match(/<h1>(.*?)<\/h1>/)[1].includes(STATES[s]), s);
    const faqs = html.match(/<details>/g).length; assert.ok(faqs >= 3 && faqs <= 4, s);
  }
});

test('new pages have valid data, matching share tags, their own words and no promises', () => {
  const seen = new Set();
  const own = (s, label) => { assert.ok(!seen.has(s), 'Repeated ' + label + ': ' + s); seen.add(s); };
  for (const f of pages) {
    const html = read(f), get = re => html.match(re)[1];
    const title = get(/<title>(.*?)</), desc = get(/name="description" content="(.*?)"/);
    own(title, 'title'); own(desc, 'description'); own(get(/<h1>(.*?)<\/h1>/), 'headline');
    for (const k of ['og', 'twitter']) assert.ok(html.includes(`="${k}:title" content="${title}"`) && html.includes(`="${k}:description" content="${desc}"`), f + ' ' + k);
    for (const [, block] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(block);
    for (const [, q] of html.matchAll(/<summary>(.*?)<\/summary>/g)) own(q, 'question');
    assert.equal(html.split('data-estimator').length, 2, f); assert.ok(html.includes(E.DISCLAIMER), f);
    assert.match(html, /NPN 20440165/, f);
    assert.doesNotMatch(html.replace(/<[^>]+>/g, ' ') + title + desc, /guaranteed|cheapest|lowest (?:price|rate)|(?:^|\s)#\s?1\b|number one|\bbest (?:price|rate)|risk[- ]free|\$\d[\d,]* a month/i, f);
  }
});

test('state copy is written for the state, not filled in from a template', () => {
  const words = s => { let text = read(statePage(s)).match(/<div class="intro">(.*?)<section class="ask"/s)[1].replace(/<section class="sec full" id="estimator">.*?<\/section>/s, '').replace(/<[^>]+>/g, ' ');
    const w = text.replaceAll(STATES[s], 'STATE').toLowerCase().match(/[a-z0-9’]+/g); return new Set(w.slice(4).map((_, i) => w.slice(i, i + 5).join(' '))); };
  const sets = slugs.map(words);
  for (let a = 0; a < 10; a++) for (let b = a + 1; b < 10; b++) {
    const shared = [...sets[a]].filter(x => sets[b].has(x)).length / Math.min(sets[a].size, sets[b].size);
    assert.ok(shared < .3, `${slugs[a]} and ${slugs[b]} share ${Math.round(shared * 100)}%`);
  }
});

test('state law lines keep the verified wording and sources', () => {
  const answer = (s, q) => { const html = read(statePage(s)), shown = html.match(new RegExp(`<summary>${q.replace('?', '\\?')}</summary><p>(.*?)</p>`))[1];
    assert.ok(html.includes(`"name":"${q}","acceptedAnswer":{"@type":"Answer","text":"${shown}"}`), s + ' FAQ data matches the page'); return shown; };
  const has = (text, lines) => { for (const line of lines) assert.ok(text.includes(line), line); };

  const mi = read(statePage('michigan')); // MCL 600.3240
  has(mi, ['usually 6 months to a year depending on how much was still owed', 'much less if the house sits empty', 'https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-600-3240']);
  assert.doesNotMatch(mi, /often six months/);

  const wi = read(statePage('wisconsin')), wiFaq = answer('wisconsin', 'Does my spouse have rights in my Wisconsin life insurance?'); // Wis. Stat. 766.61
  has(wi, ['https://docs.legis.wisconsin.gov/statutes/statutes/766"', 'even when only one name is on it and no matter whose money paid the premiums']);
  has(wiFaq, ['usually marital property, no matter whose money paid the premiums', 'your spouse may need to agree in writing', 'Wisconsin attorney']);
  assert.equal(wi.split('may need to agree in writing').length, 4); // body, FAQ and FAQ data
  assert.doesNotMatch(wi, /premiums are often paid from those earnings|premiums with shared earnings/);

  const tx = read(statePage('texas')); // Tex. Prop. Code 51.002
  has(tx, ['at least 20 days to catch up, by certified mail', 'https://statutes.capitol.texas.gov/Docs/PR/htm/PR.51.htm">at least 21 days’ notice of the sale</a>', 'more than 120 days behind']);
  has(answer('texas', 'Can a Texas foreclosure happen without a lawsuit?'), ['20-day chance to catch up and a 21-day notice', 'first Tuesday of the month', 'call the loan company right away']);

  has(read(statePage('georgia')), ['notice at least 30 days before the sale', 'advertise the sale once a week for the four weeks before it', 'first Tuesday of the month']); // O.C.G.A. 44-14-162.2, 9-13-141
  assert.doesNotMatch(read(statePage('tennessee')), /\b(?:20|twenty)[- ]days?\b/i);
});

test('the estimate adds up, and what you have comes off both ends', () => {
  let r = E.estimate(home); assert.equal(r.low, 200000); assert.equal(r.high, 200000); assert.equal(r.price, '#loan');
  r = E.estimate({ ...home, income: '60,000', extra: '15000', have: '50,000' });
  assert.equal(r.low, 150000); assert.equal(r.high, 345000);
  assert.equal(r.lines.reduce((n, l) => n + l.amount, 0), r.high);
  r = E.estimate({ goal: 'final', amount: '15000', income: 'ignored', extra: '5000' });
  assert.equal(r.low, 15000); assert.equal(r.high, 20000); assert.equal(r.price, '#final');
  r = E.estimate({ ...home, have: '900000' }); assert.equal(r.low, 0); assert.equal(r.high, 0);
});

test('empty, negative, odd and huge entries get a message, never a number', () => {
  for (const amount of ['', ' ', undefined, null, '0', '-5', '-200000', 'abc', '1e6', '20,00', '1.234', 'NaN', 'Infinity', '5000001', '999999999999999999']) {
    const r = E.estimate({ ...home, amount }); assert.equal(r.ok, false, String(amount)); assert.ok(r.errors.amount); assert.equal(r.high, undefined);
  }
  for (const key of ['income', 'extra', 'have']) for (const bad of ['-1', 'x', '99999999999']) assert.ok(E.estimate({ ...home, [key]: bad }).errors[key], key + bad);
  assert.ok(E.estimate({ goal: 'final', amount: '100001' }).errors.amount);
  assert.ok(E.estimate({ ...home, income: '50000', years: '99' }).errors.years); assert.ok(E.estimate({ ...home, income: '50000', years: 'x' }).errors.years);
  assert.ok(E.estimate({}).errors.goal);
  assert.equal(E.parse('$1,250,000.50'), 1250001);
  for (const [typed, n] of [['200k', 200000], ['$187.5K', 187500], ['k', null], ['-5k', null]]) assert.equal(E.parse(typed), n, typed);
});

test('what the estimator says about age still matches the price tool', () => {
  const c = vm.createContext({}); vm.runInContext(read('price/quote.js') + ';globalThis.P=PRICE', c);
  const years = age => c.P.quote({ age, sex: '', tobacco: 'N', health: 'good', payment: 1600, owed: 200000, years: 30 }).years;
  assert.deepEqual([60, 61, 65, 66].map(years), [30, 25, 25, 0]);
  const notes = E.estimate(home).notes.join(' '); assert.match(notes, /30 years through age 60, and up to 25 years through age 65/);
  assert.match(E.estimate({ goal: 'final', amount: '50000' }).notes.join(' '), /From age 76, our price tool stops at \$40,000/);
  assert.equal(c.P.lifeLimit(76, 'good'), 40000); assert.equal(c.P.lifeLimit(75, 'good'), E.LIMITS.final[1]);
});

test('the estimator asks only what changes the amount, and hands the balance over where no server can see it', () => {
  assert.doesNotMatch(js, /selectField\('(?:age|tobacco)'/); assert.equal(E.estimate(home).amount, 200000);
  assert.doesNotMatch(js, /\?owe=/); assert.ok(js.includes("'&owe='")); assert.ok(read('price/page.js').includes("location.hash.slice(1).split('&owe=')"));
  assert.ok(js.includes('Your numbers stay on this page. Nothing is saved or sent.'));
});

test('the license line and what happens next are on every state page and article, and match the privacy policy', () => {
  const guides = readdirSync(join(root, 'articles'), { recursive: true }).filter(f => f.endsWith('index.html')).map(f => 'articles/' + f); assert.equal(guides.length, 16);
  for (const f of [...slugs.map(statePage), ...guides]) {
    const html = read(f); assert.match(html, /<\/h1>\n<p class="ba-trust">Licensed in 10 states · NPN 20440165/, f);
    assert.ok(html.indexOf('<h3>What happens next</h3>') > 0 && html.indexOf('<h3>What happens next</h3>') < html.indexOf('<div class="ways">'), f);
    assert.ok(html.includes('We don’t sell your number or share it for marketing.'), f); // Insurers do get it for a quote, so never promise it is not shared at all.
  }
});
