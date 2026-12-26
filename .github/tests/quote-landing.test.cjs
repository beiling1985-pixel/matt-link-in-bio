// Guards the two quote landing pages that ads point to. Run: node --test .github/tests/quote-landing.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync } = require('node:fs'), { join } = require('node:path');
const { createContext, runInContext } = require('node:vm');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const words = s => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim();
const plain = v => JSON.parse(JSON.stringify(v));
const consents = html => [...html.matchAll(/<label class="t-consent"[^>]*>(<input[^>]*>)(.*?)<\/label>/gs)];
const STATES = { OH: 'Ohio', GA: 'Georgia', NC: 'North Carolina', SC: 'South Carolina', TN: 'Tennessee', KY: 'Kentucky', IN: 'Indiana', MI: 'Michigan', WI: 'Wisconsin', TX: 'Texas' };
const FIELDS = { name: 'qrName', phone: 'qrPhone', state: 'qrState', amount: 'qrAmount', age: 'qrAge' };
const PAGES = [
  { kind: 'mortgage', dir: 'mortgage-quote', label: 'Mortgage balance', ask: 'mortgage protection quote', amount: '$200,000 to $299,999', age: '40 to 49', says: ['Independent broker, not affiliated with your mortgage lender.', 'homeowners' ] },
  { kind: 'final', dir: 'final-expense-quote', label: 'Coverage goal', ask: 'final expense quote', amount: '$15,000', age: '65 to 69', says: ['whole life insurance', 'No-exam options are available, depending on your health.', 'Your premium is fixed.', 'No one can guarantee approval.', 'waiting periods', 'not affiliated with any government agency'] }
];

// Runs the real scripts, in page order, against just enough of a page to click through it.
function visit(p, userAgent = '') {
  const html = read(p.dir + '/index.html'), nodes = {}, focused = [], copied = [];
  for (const [tag, id] of html.matchAll(/<[a-z0-9]+\b[^>]*?\sid="([^"]+)"[^>]*>/g)) {
    const on = {}, attrs = {};
    nodes[id] = { id, value: '', textContent: '', checked: /\schecked\b/.test(tag), hidden: /\shidden\b/.test(tag), disabled: /\sdisabled\b/.test(tag), href: tag.match(/href="([^"]*)"/)?.[1], dataset: { quote: tag.match(/data-quote="([^"]*)"/)?.[1] },
      attrs, setAttribute(k, v) { attrs[k] = v; }, removeAttribute(k) { delete attrs[k]; }, focus() { focused.push(id); },
      addEventListener(type, fn) { on[type] = fn; }, fire(type) { const e = { preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } }; const out = on[type]?.(e); return Object.assign(e, { out }); } };
  }
  const context = createContext({ document: { getElementById: id => nodes[id] || null }, navigator: { userAgent, platform: '', maxTouchPoints: 0, clipboard: { async writeText(t) { copied.push(t); } } } });
  for (const [, src] of html.matchAll(/<script defer src="\.\.\/((?:text-us\/text-us|quote-request)\.js)"/g)) runInContext(read(src), context);
  const Q = runInContext('QUOTE_REQUEST', context), good = { name: 'Jane Doe', phone: '(330) 555-0100', state: 'OH', amount: p.amount, age: p.age, service: true, marketing: false };
  const fill = v => { for (const k in FIELDS) nodes[FIELDS[k]].value = v[k]; nodes.qrService.checked = v.service; nodes.qrMarketing.checked = v.marketing; };
  return { Q, good, nodes, focused, copied, fill, submit: () => nodes.quoteForm.fire('submit'), check: v => plain(Q.check(p.kind, { ...good, ...v })) };
}

for (const p of PAGES) {
  const file = p.dir + '/index.html', html = read(file), main = html.match(/<main.*<\/main>/s)[0], form = main.match(/<form.*<\/form>/s)[0];
  const t = (name, fn) => test(p.dir + ': ' + name, fn);

  t('the top of the page has the offer, the license, the ten states and the way to the form', () => {
    const hero = main.slice(0, main.indexOf('</section>')), trust = words(hero.match(/<section class="a-trust".*/s)[0]);
    for (const line of ['Matt Beiling, Licensed Independent Life Insurance Broker', 'NPN 20440165', 'Medina, OH', 'OH, GA, NC, SC, TN, KY, IN, MI, WI and TX']) assert.ok(trust.includes(line), line);
    assert.match(hero, /<a class="go press" href="#exact">/); assert.match(main, /<section[^>]*id="exact">.*?<form/s);
    for (const line of p.says) assert.ok(words(html).toLowerCase().includes(line.toLowerCase()) || html.toLowerCase().includes(line.toLowerCase()), line);
  });

  t('the reassurance box has its three steps in order, before the form', () => {
    const box = main.match(/<section class="q-box".*?<\/section>/s)[0];
    assert.equal(words(box.match(/<h2>(.*?)<\/h2>/)[1]), 'What Happens Next — Zero Spam Calls');
    assert.deepEqual([...box.matchAll(/<li><b>(.*?)<\/b>/g)].map(m => m[1]), ['Request your custom range', 'One licensed broker shops top carriers for you', 'Compare options in 10 minutes with zero pressure']);
    assert.ok(main.indexOf(box) < main.indexOf('<form'));
  });

  t('the page makes no promise of approval, savings or price', () => {
    assert.doesNotMatch(words(main), /guaranteed (?:approval|acceptance|issue)|you(?:’re| are) approved|everyone qualifies|cheapest|lowest price|#1\b|free insurance|government[- ]approved|act now|a month\b/i);
  });

  t('every question has a label and an error, and the choices match the script', () => {
    const { Q } = visit(p), options = id => [...form.match(new RegExp(`<select id="${id}".*?</select>`, 's'))[0].matchAll(/<option(?: value="([^"]*)")?>(.*?)<\/option>/g)].map(m => [m[1], m[2]]).slice(1);
    for (const [key, id] of Object.entries({ ...FIELDS })) { assert.match(form, new RegExp(`<label[^>]*for="${id}"`), id); assert.ok(form.includes(`id="${key}Error"`), key); }
    assert.match(form, /type="tel" id="qrPhone"/);
    assert.deepEqual(Object.fromEntries(options('qrState')), STATES);
    assert.deepEqual(options('qrAmount').map(o => o[1]), plain(Q.KINDS[p.kind].amounts)); assert.deepEqual(options('qrAge').map(o => o[1]), plain(Q.KINDS[p.kind].ages));
    for (const [, ids] of form.matchAll(/aria-describedby="([^"]+)"/g)) for (const id of ids.split(' ')) assert.ok(form.includes(`id="${id}"`), id);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length);
  });

  t('the two consent boxes match /text-us/ word for word, unchecked and not required', () => {
    const boxes = consents(form), wanted = consents(read('text-us/index.html'));
    assert.equal(form.match(/type="checkbox"/g).length, 2); assert.equal(wanted.length, 2);
    assert.deepEqual(boxes.map(b => words(b[2])), wanted.map(b => words(b[2])));
    for (const [, input] of boxes) { assert.doesNotMatch(input, /\s(?:checked|required)\b/); assert.match(input, /autocomplete="off"/); }
    assert.ok(words(form).includes('You can get a quote without checking either one.'));
  });

  t('the policy links and the promise not to share or sell sit inside the form', () => {
    assert.match(form, /href="\.\.\/privacy\/"/); assert.match(form, /href="\.\.\/sms-terms\/"/);
    for (const line of ['Your mobile opt-in data is never shared with or sold to third parties for marketing.', 'Consent to receive texts is not a condition of any purchase.', 'Message frequency varies.', 'Message and data rates may apply.']) assert.ok(words(form).includes(line), line);
  });

  t('the page links to the estimator and the articles, and both sitemaps list it once', () => {
    for (const d of ['estimator', 'articles']) assert.ok(main.includes(`href="../${d}/"`), d);
    const url = `https://beilingagency.com/${p.dir}/`;
    assert.equal(read('sitemap.xml').split(`<loc>${url}</loc>`).length, 2); assert.equal(read('sitemap.txt').split('\n').filter(l => l === url).length, 1);
    assert.match(html, /name="robots" content="index,follow/); assert.ok(html.includes(`rel="canonical" href="${url}"`)); assert.doesNotMatch(html, /beilingagency\.com\/text-us\//);
  });

  t('every missing or made-up answer gets its own message', () => {
    const { check } = visit(p), keys = v => Object.keys(check(v).errors || {});
    assert.deepEqual(keys({}), []);
    for (const [key, values] of Object.entries({ name: ['', '   ', '123', 'a'.repeat(81)], phone: ['', '123', '330-155-0100'], state: ['', 'CA', 'toString'], amount: ['', '$1'], age: ['', '12'] })) for (const v of values) assert.deepEqual(keys({ [key]: v }), [key], key + ' ' + v);
  });

  t('a quote never depends on consent, and the message records each choice', () => {
    const { check } = visit(p);
    for (const [service, marketing] of [[false, false], [true, false], [false, true], [true, true]]) {
      const { ok, message } = check({ service, marketing }); assert.ok(ok);
      assert.ok(message.includes('quote follow-up texts: ' + (service ? 'YES' : 'NO'))); assert.ok(message.includes('check-in texts: ' + (marketing ? 'YES' : 'NO')));
    }
    for (const line of ['Hi Beiling Agency, this is Jane Doe.', p.ask, `beilingagency.com/${p.dir}/`, 'Mobile: 330-555-0100', 'State: Ohio', p.label + ': ' + p.amount, 'Age range: ' + p.age]) assert.ok(check({}).message.includes(line), line);
  });

  t('an incomplete form shows errors, moves to the first one and never reaches the confirmation', () => {
    const v = visit(p), n = v.nodes;
    assert.equal(n.quoteButton.disabled, false, 'the button works once the script runs');
    v.fill({ ...v.good, phone: '12', age: '' }); assert.ok(v.submit().prevented);
    assert.equal(v.focused.at(-1), 'qrPhone'); assert.match(n.phoneError.textContent, /10-digit/); assert.equal(n.qrPhone.attrs['aria-invalid'], 'true');
    assert.match(n.ageError.textContent, /age range/); assert.equal(n.nameError.textContent, '');
    assert.equal(n.quoteDone.hidden, true); assert.equal(n.quoteForm.hidden, false);
    n.qrPhone.fire('input'); assert.equal(n.phoneError.textContent, ''); assert.equal(n.qrPhone.attrs['aria-invalid'], undefined);
  });

  t('a complete form confirms, with the same message ready to text, email or copy', async () => {
    const v = visit(p), n = v.nodes, name = 'Zoë <b>O’Neil</b> & Co', to = n.sendEmail.href;
    v.fill({ ...v.good, name }); assert.ok(v.submit().prevented);
    assert.equal(n.quoteForm.hidden, true); assert.equal(n.quoteDone.hidden, false); assert.equal(v.focused.at(-1), 'quoteTitle');
    const message = n.quoteMessage.textContent; assert.ok(message.includes(name));
    assert.ok(n.sendText.href.startsWith('sms:+14704703871?body=')); assert.equal(decodeURIComponent(n.sendText.href.split('body=')[1]), message);
    assert.ok(n.sendEmail.href.startsWith(to + '?subject=')); assert.equal(decodeURIComponent(n.sendEmail.href.split('&body=')[1]), message);
    assert.ok(n.sendText.fire('click').stopped && n.sendEmail.fire('click').stopped, 'the contact chooser would replace the message');
    await n.copyQuote.fire('click').out; assert.deepEqual(v.copied, [message]);
    n.editQuote.fire('click'); assert.equal(n.quoteForm.hidden, false); assert.equal(n.quoteDone.hidden, true);
  });

  t('iPhones get the link style the contact chooser already uses', () => {
    const v = visit(p, 'iPhone'); v.fill(v.good); v.submit(); assert.ok(v.nodes.sendText.href.startsWith('sms:+14704703871&body='));
  });

  t('the page never claims a request was sent, and keeps answers out of recordings', () => {
    const done = words(main.slice(main.indexOf('id="quoteDone"'), main.indexOf('</section>', main.indexOf('id="quoteDone"'))));
    assert.ok(done.includes('Nothing has been sent yet.')); assert.doesNotMatch(done, /has been received|successfully|we got your/i);
    assert.doesNotMatch(form.match(/<form[^>]*>/)[0], /\saction=/); assert.match(html, /<body[^>]*data-recording="off"/); assert.match(main, /<noscript>/);
    for (const id of ['quoteForm', 'quoteDone']) assert.match(main, new RegExp(`id="${id}"[^>]*data-clarity-mask="true"`));
  });
}

test('the shared script stores nothing, sends nothing and never ticks a box', () => {
  assert.doesNotMatch(read('quote-request.js'), /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML|\.checked\s*=[^=]/);
});

test('the policy pages name both quote forms as ways to opt in', () => {
  for (const f of ['privacy/index.html', 'sms-terms/index.html']) for (const p of PAGES) assert.ok(read(f).match(/<main.*<\/main>/s)[0].includes(`href="../${p.dir}/"`), f + ' ' + p.dir);
});
