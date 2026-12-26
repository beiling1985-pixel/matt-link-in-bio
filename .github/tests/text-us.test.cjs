// Guards the text message opt-in page that A2P 10DLC reviewers read. Run: node --test .github/tests/text-us.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync } = require('node:fs'), { join } = require('node:path');
const { createContext, runInContext } = require('node:vm');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const PAGE = 'text-us/index.html', html = read(PAGE), main = html.match(/<main.*<\/main>/s)[0], form = main.match(/<form.*<\/form>/s)[0];
const words = s => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim();
const SERVICE = 'I agree to receive appointment reminders, policy service updates, and requested quote follow-up texts from Beiling Agency at the number provided. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out, HELP for help.';
const MARKETING = 'I agree to receive optional coverage tips and periodic check-in texts from Beiling Agency. Consent is not a condition of purchase. Reply STOP to opt out.';
const STATES = { OH: 'Ohio', GA: 'Georgia', NC: 'North Carolina', SC: 'South Carolina', TN: 'Tennessee', KY: 'Kentucky', IN: 'Indiana', MI: 'Michigan', WI: 'Wisconsin', TX: 'Texas' };
const INTERESTS = ['Mortgage Protection', 'Final Expense', 'Term Life', 'Policy Review'];
const plain = v => JSON.parse(JSON.stringify(v));
const GOOD = { name: 'Jane Doe', phone: '(330) 555-0100', state: 'OH', interest: 'Term Life', service: true, marketing: false };

// Runs the real script against just enough of a page to click through it.
function visit(userAgent = '') {
  const nodes = {}, focused = [];
  for (const [tag, id] of html.matchAll(/<[a-z0-9]+\b[^>]*?\sid="([^"]+)"[^>]*>/g)) {
    const on = {}, attrs = {};
    nodes[id] = { id, value: '', textContent: '', checked: /\schecked\b/.test(tag), hidden: /\shidden\b/.test(tag), disabled: /\sdisabled\b/.test(tag), href: tag.match(/href="([^"]*)"/)?.[1],
      attrs, setAttribute(k, v) { attrs[k] = v; }, removeAttribute(k) { delete attrs[k]; }, focus() { focused.push(id); },
      addEventListener(type, fn) { on[type] = fn; }, fire(type) { const e = { stopped: false, prevented: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } }; const out = on[type]?.(e); return Object.assign(e, { out }); } };
  }
  const copied = [], context = createContext({ document: { getElementById: id => nodes[id] || null }, navigator: { userAgent, platform: '', maxTouchPoints: 0, clipboard: { async writeText(t) { copied.push(t); } } } });
  runInContext(read('text-us/text-us.js') + ';globalThis.T=TEXT_OPT_IN', context);
  const fill = v => { nodes.oiName.value = v.name; nodes.oiPhone.value = v.phone; nodes.oiState.value = v.state; nodes.oiInterest.value = v.interest; nodes.oiService.checked = v.service; nodes.oiMarketing.checked = v.marketing; };
  return { T: context.T, nodes, focused, copied, fill, submit: () => nodes.optIn.fire('submit') };
}

test('the page names the business, the license and all ten states', () => {
  assert.equal(words(main.match(/<h1>(.*?)<\/h1>/)[1]), 'Text with Matt Beiling — Beiling Agency');
  for (const line of ['Licensed Life Insurance Broker', 'NPN 20440165', 'Medina, OH', 'Licensed in OH, GA, NC, SC, TN, KY, IN, MI, WI and TX']) assert.ok(words(main).includes(line), line);
  assert.match(html, /name="robots" content="index,follow/); assert.match(html, /rel="canonical" href="https:\/\/beilingagency\.com\/text-us\/"/);
  assert.doesNotMatch(html, /beilingagency\.com\/sms-terms\//, 'left over from the SMS terms page');
});

test('the form asks for a name, a mobile phone, a licensed state and an interest, each with a label and an error', () => {
  for (const id of ['oiName', 'oiPhone', 'oiState', 'oiInterest', 'oiService', 'oiMarketing']) assert.match(form, new RegExp(`<label[^>]*for="${id}"`), id);
  assert.match(form, /type="tel" id="oiPhone"/);
  const options = id => [...form.match(new RegExp(`<select id="${id}".*?</select>`, 's'))[0].matchAll(/<option(?: value="([^"]*)")?>(.*?)<\/option>/g)].map(m => [m[1], m[2]]).slice(1);
  assert.deepEqual(Object.fromEntries(options('oiState')), STATES); assert.deepEqual(options('oiInterest').map(o => o[1]), INTERESTS);
  for (const [, ids] of form.matchAll(/aria-describedby="([^"]+)"/g)) for (const id of ids.split(' ')) assert.ok(form.includes(`id="${id}"`), id);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length);
});

test('there are two separate consent boxes, word for word, both unchecked and neither required', () => {
  const boxes = [...form.matchAll(/<label class="t-consent"[^>]*>(<input[^>]*>)(.*?)<\/label>/gs)];
  assert.equal(form.match(/type="checkbox"/g).length, 2);
  assert.deepEqual(boxes.map(b => words(b[2])), [SERVICE, MARKETING]);
  for (const [, input] of boxes) { assert.doesNotMatch(input, /\s(?:checked|required)\b/); assert.match(input, /autocomplete="off"/, 'browsers must not restore a tick on reload'); }
  assert.doesNotMatch(read('text-us/text-us.js'), /\.checked\s*=[^=]/, 'the script never ticks a box');
});

test('the policy links and the promise not to share or sell sit inside the form', () => {
  assert.match(form, /href="\.\.\/privacy\/"/); assert.match(form, /href="\.\.\/sms-terms\/"/);
  assert.ok(words(form).includes('Your mobile opt-in data is never shared with or sold to third parties for marketing.'));
  assert.ok(words(form).includes('Consent to receive texts is not a condition of any purchase.'));
});

test('the policy pages link here in the text and the footer, and describe the same program', () => {
  for (const f of ['privacy/index.html', 'sms-terms/index.html']) {
    const page = read(f), body = page.match(/<main.*<\/main>/s)[0];
    assert.match(body, /href="\.\.\/text-us\/"/, f); assert.match(page.match(/<footer>.*<\/footer>/s)[0], /href="\.\.\/text-us\/"/, f);
    assert.match(words(body), /coverage tips and check-ins/i, f);
  }
  assert.ok(words(read('sms-terms/index.html')).includes('Just visiting this website does not sign you up for texts.'));
});

test('both sitemaps list the page once', () => {
  assert.equal(read('sitemap.xml').split('<loc>https://beilingagency.com/text-us/</loc>').length, 2);
  assert.equal(read('sitemap.txt').split('\n').filter(l => l === 'https://beilingagency.com/text-us/').length, 1);
});

test('US numbers work however they are typed, and nothing else does', () => {
  const { T } = visit();
  for (const ok of ['3305550100', '330-555-0100', '(330) 555-0100', '330.555.0100', '+1 330 555 0100', '1-330-555-0100']) assert.equal(T.phone(ok), '330-555-0100', ok);
  for (const bad of ['', null, undefined, '555-0100', '130-555-0100', '330-155-0100', '330-555-01000', '+44 20 7946 0958', '330-555-0100 x5', 'call me']) assert.equal(T.phone(bad), null, String(bad));
});

test('every missing or made-up answer gets its own message', () => {
  const { T } = visit(), keys = v => Object.keys(plain(T.check({ ...GOOD, ...v })).errors || {});
  assert.deepEqual(plain(T.STATES), STATES); assert.deepEqual(plain(T.INTERESTS), INTERESTS);
  assert.deepEqual(keys({}), []);
  for (const [key, values] of Object.entries({ name: ['', '   ', '123', 'a'.repeat(81)], phone: ['', '123'], state: ['', 'CA', 'toString'], interest: ['', 'Auto'] })) for (const v of values) assert.deepEqual(keys({ [key]: v }), [key], key + ' ' + v);
  assert.deepEqual(Object.keys(plain(T.check({})).errors), ['name', 'phone', 'state', 'interest', 'consent']);
});

test('either consent is enough alone, none is not, and the message records each choice', () => {
  const { T } = visit(), ask = (service, marketing) => plain(T.check({ ...GOOD, service, marketing }));
  assert.deepEqual(Object.keys(ask(false, false).errors), ['consent']);
  for (const [s, m] of [[true, false], [false, true], [true, true]]) {
    const { ok, message } = ask(s, m); assert.ok(ok);
    assert.ok(message.includes('quote follow-up texts: ' + (s ? 'YES' : 'NO'))); assert.ok(message.includes('check-in texts: ' + (m ? 'YES' : 'NO')));
  }
  for (const line of ['this is Jane Doe.', 'Mobile: 330-555-0100', 'State: Ohio', 'Interest: Term Life', 'beilingagency.com/text-us/']) assert.ok(ask(true, false).message.includes(line), line);
});

test('an incomplete form shows errors, moves to the first one and never reaches the confirmation', () => {
  const v = visit(), n = v.nodes;
  assert.equal(n.optInButton.disabled, false, 'the button works once the script runs');
  v.fill({ ...GOOD, phone: '12', service: false });
  assert.ok(v.submit().prevented);
  assert.equal(v.focused.at(-1), 'oiPhone'); assert.match(n.phoneError.textContent, /10-digit/); assert.equal(n.oiPhone.attrs['aria-invalid'], 'true');
  assert.match(n.consentError.textContent, /at least one box/); assert.equal(n.nameError.textContent, '');
  assert.equal(n.optInDone.hidden, true); assert.equal(n.optIn.hidden, false);
  n.oiMarketing.fire('input'); assert.equal(n.consentError.textContent, ''); assert.equal(n.oiService.attrs['aria-invalid'], undefined);
});

test('a complete form confirms, with the same message ready to text, email or copy', async () => {
  const v = visit(), n = v.nodes, name = 'Zoë <b>O’Neil</b> & Co';
  assert.equal(n.optInDone.hidden, true);
  const to = n.sendEmail.href; v.fill({ ...GOOD, name }); assert.ok(v.submit().prevented);
  assert.equal(n.optIn.hidden, true); assert.equal(n.optInDone.hidden, false); assert.equal(v.focused.at(-1), 'optInTitle');
  const message = n.optInMessage.textContent; assert.ok(message.includes(name));
  assert.ok(n.sendText.href.startsWith('sms:+14704703871?body=')); assert.equal(decodeURIComponent(n.sendText.href.split('body=')[1]), message);
  assert.ok(n.sendEmail.href.startsWith(to + '?subject=')); assert.equal(decodeURIComponent(n.sendEmail.href.split('&body=')[1]), message);
  assert.ok(n.sendText.fire('click').stopped && n.sendEmail.fire('click').stopped, 'the contact chooser would replace the message');
  assert.match(main, /id="sendText"[^>]*>Open my texting app<\/a>\s*<button[^>]*id="copyOptIn">Copy message</);
  await n.copyOptIn.fire('click').out; assert.deepEqual(v.copied, [message]);
  n.editOptIn.fire('click'); assert.equal(n.optIn.hidden, false); assert.equal(n.optInDone.hidden, true);
});

test('iPhones get the link style the contact chooser already uses', () => {
  const v = visit('iPhone'); v.fill(GOOD); v.submit();
  assert.ok(v.nodes.sendText.href.startsWith('sms:+14704703871&body='));
});

test('the page never claims a message was sent, and keeps answers out of recordings, storage and markup', () => {
  const js = read('text-us/text-us.js'), done = words(main.slice(main.indexOf('id="optInDone"')));
  assert.ok(done.includes('Nothing has been sent yet.')); assert.doesNotMatch(done, /you are now (?:opted in|subscribed)|successfully|has been received/i);
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML/);
  assert.doesNotMatch(form.match(/<form[^>]*>/)[0], /\saction=/); assert.match(html, /<body[^>]*data-recording="off"/); assert.match(main, /<noscript>/);
  for (const id of ['optIn', 'optInDone']) assert.match(main, new RegExp(`id="${id}"[^>]*data-clarity-mask="true"`));
});
