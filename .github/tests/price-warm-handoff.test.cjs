// Guards what happens after the price: taps, the text to Matt and the spouse link. Run: node --test .github/tests/price-warm-handoff.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync } = require('node:fs'), { join } = require('node:path'), vm = require('node:vm');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const page = read('price/index.html'), ui = read('price/page.js'), code = read('price/handoff.js'), letter = read('learn/mortgage-protection-letter.html');
const words = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), plain = v => JSON.parse(JSON.stringify(v));
const panel = page.match(/<section class="hand".*?<\/section>/s)[0];
const PRIVATE = /health|tobacco|nicotine|smok|\bage\b|\bdob\b|birth|phone|email|@|\bname\b|street|address|\bowed?\b|balance|account/i;

function load({ search = '', links = [] } = {}) {
  const c = vm.createContext({ URL, URLSearchParams, location: { search, href: 'https://beilingagency.com/learn/x.html' + search, origin: 'https://beilingagency.com' }, document: { querySelectorAll: () => links } });
  vm.runInContext(read('price/ref.js') + code + ';globalThis.H=HANDOFF;globalThis.R=PARTNER_REF', c); return c;
}
const { H, R } = load();
const CHOICES = Object.entries(H.COVERS).flatMap(([mode, covers]) => [...covers].map((_, pick) => ({ mode, pick, months: mode === 'pay' ? (pick + 1) * 12 : undefined, range: [65, 115] })));

// The real panel script, against just enough of a page to tap through it.
function visit({ ref = '', share, userAgent = '', clipboard = true, state = '' } = {}) {
  const nodes = {}, copied = [], shared = [];
  const node = (id, dataset = {}) => { const on = {}, attrs = {}; return { id, dataset, attrs, value: '', textContent: '', hidden: false, setAttribute(k, v) { attrs[k] = v; }, focus() {}, addEventListener(t, f) { on[t] = f; }, fire(t) { const e = { stopPropagation() { this.stopped = true; } }; const out = on[t]?.(e); return { e, out }; } }; };
  for (const [, id] of page.matchAll(/\sid="([^"]+)"/g)) nodes[id] = node(id);
  nodes.qrState.value = state;
  const keys = [...panel.matchAll(/data-tap="(\w+)" data-v="(\w+)"/g)].map(m => node('', { tap: m[1], v: m[2] }));
  const window = {}, c = vm.createContext({ URLSearchParams, window, location: { origin: 'https://beilingagency.com', pathname: '/price/' }, matchMedia: () => ({ matches: true }),
    document: { getElementById: id => nodes[id], querySelectorAll: () => keys },
    navigator: { userAgent, platform: '', maxTouchPoints: 0, share: share && (async d => { shared.push(d); if (share !== true) throw share; }), clipboard: { async writeText(t) { if (!clipboard) throw Error('blocked'); copied.push(t); } } } });
  vm.runInContext(code + ';globalThis.H=HANDOFF', c);
  const update = c.H.mount({ ref }), key = (t, v) => keys.find(k => k.dataset.tap === t && k.dataset.v === v);
  return { nodes, copied, shared, update, key, tap: (t, v) => key(t, v).fire('click'), sent: () => decodeURIComponent(nodes.smsSend.attrs.href.split('body=')[1]) };
}
const PAY2 = { mode: 'pay', pick: 1, months: 24, range: [65, 115] }, LOAN = { mode: 'loan', pick: 2, range: [52, 81] };

test('three optional questions sit under the price as real toggle buttons', () => {
  const groups = [...panel.matchAll(/<div class="hand-q" role="group" aria-labelledby="(\w+)"><p id="\1">(.*?)<\/p><div>(.*?)<\/div>/g)].map(m => [m[2], [...m[3].matchAll(/<button type="button" class="tap"[^>]*aria-pressed="false">(.*?)<\/button>/g)].map(b => b[1])]);
  assert.deepEqual(groups, [
    ['Does that range fit your monthly budget?', ['Yes', 'Needs to be lower', 'Just checking']],
    ['Current coverage', ['No life insurance yet', 'Only through work', 'Have a policy to review']],
    ['Timing', ['Ready this week', 'Within 30 days', 'Just researching']]]);
  assert.doesNotMatch(panel, /<form|required/); assert.ok(Number(page.match(/\.tap\{[^}]*min-height:(\d+)px/)[1]) >= 44);
  assert.ok(page.indexOf('id="price"') < page.indexOf('id="handoff"') && page.indexOf('id="handoff"') < page.indexOf('id="exact"'));
  for (const [, id] of code.matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(page.includes(`id="${id}"`), id);
});

test('a tap updates the text and the hint, one answer per question, and a second tap takes it back', () => {
  const v = visit(); v.update(PAY2);
  v.tap('fit', 'yes'); v.tap('gap', 'work'); v.tap('when', 'week');
  assert.equal(v.key('fit', 'yes').attrs['aria-pressed'], 'true'); assert.match(v.nodes.tapHint.textContent, /text or call is the next step/);
  for (const s of ["fits my monthly budget", 'only have life insurance through work', "ready this week"]) assert.ok(v.sent().includes(s), s);
  v.tap('when', 'research'); assert.equal(v.key('when', 'week').attrs['aria-pressed'], 'false'); assert.match(v.nodes.tapHint.textContent, /No pressure/);
  v.tap('fit', 'lower'); assert.match(v.nodes.tapHint.textContent, /fewer years above/);
  v.tap('gap', 'work'); assert.doesNotMatch(v.sent(), /through work/);
});

test('a budget answer is dropped when the price changes, and the others stay', () => {
  const v = visit(); v.update(PAY2); v.tap('fit', 'lower'); v.tap('gap', 'none');
  v.update({ ...PAY2, pick: 0, months: 12, range: [36, 57] });
  assert.equal(v.key('fit', 'lower').attrs['aria-pressed'], 'false'); assert.ok(v.sent().includes('$36–$57') && v.sent().includes("don't have life insurance yet") && !/to be lower/.test(v.sent()));
});

test('the text carries the price, the kind, the answers and the partner tag', () => {
  assert.equal(H.message(PAY2, { fit: 'yes', gap: 'none', when: 'month' }, 'canton-ask'),
    "Hi Beiling Agency, I used your price tool. I'm looking at whole life for 2 years of mortgage payments, about $65–$115 a month (estimate). That range fits my monthly budget. I don't have life insurance yet. I'd like it in place within 30 days. Can you get me an exact price? (Ref: canton-ask)");
  assert.match(H.message(LOAN), /term life to pay off my full mortgage, about \$52–\$81 a month/); assert.doesNotMatch(H.message(LOAN), /Ref:/);
  assert.match(H.message({ ...PAY2, months: 14 }), /whole life for 14 months of mortgage payments/);
});

test('the text and the link never carry a private detail, even if one is handed in', () => {
  const extra = { health: 'major', tobacco: 'T', age: 47, owed: 237000, payment: 1234, phone: '3305550100', email: 'a@b.co', address: '1 Main Street', cover: 237000 };
  for (const c of CHOICES) {
    const v = { ...c, ...extra }, body = H.message(v, { fit: 'yes', gap: 'review', when: 'week', ...extra }), url = H.link('https://beilingagency.com/price/', v, { state: 'OH', ref: 'canton-ask', ...extra });
    for (const s of [body, url]) { assert.doesNotMatch(s, PRIVATE); assert.doesNotMatch(s, /237|1234|330555|Main|\b47\b|major/); }
    assert.deepEqual([...new URLSearchParams(url.split('#')[1].split('&').slice(1).join('&')).keys()], ['cover', 'range', 'state']);
  }
  const given = ui.match(/handoff\(\{([^}]*)\}\)/)[1]; assert.equal(given.trim(), 'mode, pick: i, months: x.months, range: x.range');
  assert.doesNotMatch(code + read('price/ref.js'), /fetch\(|sendBeacon|XMLHttpRequest|localStorage|sessionStorage|innerHTML/);
});

test('every shared link opens on the same choice, and a broken one is ignored', () => {
  for (const v of CHOICES) assert.deepEqual(plain(H.open(new URL(H.link('https://beilingagency.com/price/', v, { state: 'TN' })).hash)), { mode: v.mode, pick: v.pick, range: [65, 115], state: 'TN' });
  assert.equal(H.open('#pay&cover=3&months=26&range=65-115').months, 26);
  assert.equal(H.link('https://x/', LOAN, { state: 'CA' }), 'https://x/#loan&cover=100&range=52-81');
  for (const bad of ['', '#pay', '#loan&owe=200000', '#constructor&cover=1', '#loan&cover=99', '#%E0%A4%A']) assert.equal(H.open(bad), null, bad);
  assert.deepEqual(plain(H.open('#pay&cover=1&range=90-10&state=<b>&months=99')), { mode: 'pay', pick: 0 });
});

test('sharing uses the phone share sheet, then the clipboard, and says what happened', async () => {
  let v = visit({ ref: 'canton-ask', state: 'OH' }); v.update(LOAN); await v.nodes.spouse.fire('click').out;
  assert.deepEqual(v.copied, ['https://beilingagency.com/price/?ref=canton-ask#loan&cover=100&range=52-81&state=OH']); assert.equal(v.nodes.shareStatus.textContent, 'Link copied');
  v = visit({ share: true }); v.update(LOAN); await v.nodes.spouse.fire('click').out; assert.equal(v.shared.length, 1); assert.equal(v.copied.length, 0); assert.doesNotMatch(JSON.stringify(v.shared), PRIVATE);
  v = visit({ share: Object.assign(Error(), { name: 'AbortError' }) }); v.update(LOAN); await v.nodes.spouse.fire('click').out; assert.equal(v.copied.length, 0);
  v = visit({ share: Error('no') }); v.update(LOAN); await v.nodes.spouse.fire('click').out; assert.equal(v.copied.length, 1);
  v = visit({ clipboard: false }); v.update(LOAN); await v.nodes.spouse.fire('click').out; assert.match(v.nodes.shareStatus.textContent, /^Copy this link: https:/);
  assert.match(panel, /id="spouse">Share with my spouse</);
});

test('the message stays the homeowner’s: edits survive a new price until they ask for a fresh one', () => {
  const v = visit(), n = v.nodes; v.update(PAY2); assert.equal(n.smsReset.hidden, true);
  n.smsDraft.value = 'My words & more'; n.smsDraft.fire('input'); assert.equal(v.sent(), 'My words & more'); assert.equal(n.smsReset.hidden, false); assert.equal(n.smsStale.hidden, true);
  v.update(LOAN); assert.equal(v.sent(), 'My words & more'); assert.equal(n.smsStale.hidden, false);
  n.smsReset.fire('click'); assert.match(v.sent(), /term life to pay off my full mortgage/); assert.equal(n.smsReset.hidden, true); assert.equal(n.smsStale.hidden, true);
});

test('the send link follows the site’s SMS format and opens the message as written', () => {
  let v = visit(); v.update(PAY2); assert.ok(v.nodes.smsSend.attrs.href.startsWith('sms:+14704703871?body=')); assert.ok(v.nodes.smsSend.fire('click').e.stopped);
  v = visit({ userAgent: 'iPhone' }); v.update(PAY2); assert.ok(v.nodes.smsSend.attrs.href.startsWith('sms:+14704703871&body='));
  assert.match(panel, /id="smsSend"[^>]*href="sms:\+14704703871\?body=[^"]+">Text Matt this summary<\/a>/); assert.match(panel, /<label[^>]*for="smsDraft">/);
  for (const line of ['nothing goes out until you press send', 'including an AI assistant', 'Message and data rates may apply', 'Reply STOP to opt out']) assert.ok(words(panel).includes(line), line);
});

test('payments are whole life and the loan is term life, everywhere the page says so', () => {
  assert.deepEqual(plain(H.KIND), { pay: 'whole life', loan: 'term life', final: 'whole life', family: 'term life' });
  assert.match(page, /id="pay"[^>]*><span><b>House payments<\/b><i>Whole life, /); assert.match(page, /id="loan"[^>]*><span><b>The mortgage<\/b><i>Term life, /);
  assert.match(ui, /\['pay', 'House payments', 'Whole life insurance /); assert.match(ui, /\['loan', 'The mortgage', 'Term life insurance /);
  const v = visit(); v.update(PAY2); assert.equal(v.nodes.typeName.textContent, 'Whole life insurance'); assert.equal(v.nodes.typeFor.textContent, 'for 2 years of mortgage payments');
  v.update(LOAN); assert.equal(v.nodes.typeName.textContent, 'Term life insurance'); assert.equal(v.nodes.typeFor.textContent, 'to pay off the full mortgage');
});

test('someone moved from the loan to payments gets a price, and still sees why', () => {
  // The real answer() from the page, for a 70-year-old who picked the loan and is asked one more question.
  const answer = ui.match(/  function answer\(id, v\) \{[\s\S]*?\n  \}\n/)[0], paths = ui.match(/const PATH = \{[\s\S]*?\n  \};/)[0];
  const run = vm.runInNewContext(`(() => { ${paths}
    const NEEDS = { pay: ['payment'], loan: ['owed', 'years'] }, OTHERWISE = { loan: 'pay', family: 'final' }, me = {}, done = new Set(PATH.loan), log = [];
    let path = PATH.loan, at = path.length - 1, edit = '', extra = null, mode = 'loan', refused = false;
    const barred = m => m in OTHERWISE, push = () => {}, begin = () => {}, question = () => log.push('ask ' + path[at]), show = () => log.push('show ' + mode + ' ' + refused);
    ${answer} answer('health', 'good'); answer('payment', 3000); return log; })()`);
  assert.deepEqual(plain(run), ['ask payment', 'show pay true']); assert.match(page, /id="why" role="status"/);
});

test('a partner tag is cleaned, never holds contact details, and follows links to the price tool', () => {
  assert.equal(R.read('?ref=canton-ask'), 'canton-ask'); assert.equal(R.read('?src=Canton%20Ask'), 'canton-ask'); assert.equal(R.read('?partner=a%3Cb%3E'), 'a-b');
  for (const bad of ['?ref=a%40b.co', '?ref=330-555-0100', '?ref=%3C%3E', '']) assert.equal(R.read(bad), '');
  assert.ok(R.clean('x'.repeat(90)).length <= 40);
  const link = (origin, pathname) => ({ origin, pathname, href: origin + pathname }), links = [link('https://beilingagency.com', '/price/'), link('https://beilingagency.com', '/learn/'), link('https://example.com', '/price/')];
  load({ search: '?ref=canton-ask', links }); assert.deepEqual(links.map(l => l.href), ['https://beilingagency.com/price/?ref=canton-ask', 'https://beilingagency.com/learn/?ref=canton-ask', 'https://example.com/price/']);
});

test('the letter page offers the price tool in its opening, before the sample letter and the article', () => {
  const cta = letter.match(/<a class="d-cost[^>]*href="\.\.\/price\/">(.*?)<\/a>/); assert.ok(cta);
  assert.equal(words(cta[1]), 'Check what mortgage protection actually costs — 1 minute, no phone number required');
  assert.ok(letter.indexOf('<h1') < cta.index && cta.index < letter.indexOf('class="d-fig') && cta.index < letter.indexOf('d-body')); assert.match(letter, /src="\.\.\/price\/ref\.js"/);
});

test('guardrails: website form still off, license and ten states still on the page', () => {
  assert.match(read('quote-submit.js'), /\bENABLED = false\b/);
  for (const s of ['NPN 20440165', 'Ohio', 'Georgia', 'North Carolina', 'South Carolina', 'Tennessee', 'Kentucky', 'Indiana', 'Michigan', 'Wisconsin', 'Texas']) assert.ok(page.includes(s), s);
  assert.equal(H.STATES.length, 10); assert.doesNotMatch(panel, /★|\bstars?\b|testimonial|reviews\b/i);
});

test('shared payment coverage keeps the actual number of months when a cap lands on a whole year', () => {
  for (const [pick, months] of [[1, 12], [2, 24], [2, 25]]) {
    const shown = { ...PAY2, pick, months };
    const shared = H.open(new URL(H.link('https://beilingagency.com/price/', shown)).hash);
    assert.equal(shared.months, months);
    assert.equal(H.label(shared), H.label(shown));
  }
});
