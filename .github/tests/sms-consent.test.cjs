// Every form that asks for a phone number offers text consent the way carriers
// require for A2P 10DLC: optional, unchecked, with frequency, rates, STOP and
// HELP, "not a condition of purchase", and links to the Privacy Policy, SMS
// Terms and Terms. The policy pages name who is texted, honestly scoped.
// Run: node --test .github/tests/sms-consent.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync } = require('node:fs'), { join } = require('node:path'), { execSync } = require('node:child_process');
const root = join(__dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8');
const words = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const pages = execSync('git ls-files "*.html"', { cwd: root }).toString().trim().split('\n').filter(f => !/^(seo|test|redesign-src)\//.test(f));
const phoneForms = pages.flatMap(f => [...read(f).matchAll(/<form\b[^>]*>.*?<\/form>/gs)].map(m => ({ f, form: m[0] })).filter(x => /type="tel"/.test(x.form)));

test('the phone forms are the ones we expect', () => {
  assert.deepEqual([...new Set(phoneForms.map(x => x.f))].sort(),
    ['final-expense-quote/index.html', 'mortgage-quote/index.html', 'ohio.html', 'price/index.html', 'text-us/index.html']);
});

test('every phone form offers optional, unchecked text consent with the carrier disclosures', () => {
  for (const { f, form } of phoneForms) {
    const boxes = [...form.matchAll(/<input\b[^>]*type="checkbox"[^>]*>/g)].map(m => m[0]).filter(tag => /name="consent/.test(tag));
    assert.ok(boxes.length >= 1, f + ': no consent box');
    for (const tag of boxes) {
      assert.doesNotMatch(tag, /\brequired\b/, f + ': consent must be optional');
      assert.doesNotMatch(tag, /\bchecked\b/, f + ': consent must start unchecked');
    }
    const text = words(form);
    for (const line of ['Message frequency varies', 'rates may apply', 'STOP', 'HELP', 'not a condition'])
      assert.ok(text.includes(line), `${f}: missing "${line}"`);
    const prefix = f.includes('/') && !f.startsWith('price/') ? '../' : '';
    for (const href of [prefix + 'privacy/', prefix + 'sms-terms/', prefix + 'terms.html#sms-terms'])
      assert.ok(form.includes(`href="${href}"`), `${f}: missing link ${href}`);
  }
});

test('the live quote forms keep the two consent boxes the intake contract hashes', () => {
  const service = 'I agree to receive appointment reminders, policy service updates, and requested quote follow-up texts from Beiling Agency at the number provided. Message frequency varies. Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help.';
  const marketing = 'I agree to receive optional coverage tips and periodic check-in texts from Beiling Agency. Consent is not a condition of purchase. Reply STOP to opt out.';
  for (const f of ['final-expense-quote/index.html', 'mortgage-quote/index.html', 'price/index.html', 'text-us/index.html']) {
    const html = read(f);
    assert.ok(html.includes(`name="consent_service" autocomplete="off" aria-describedby="${f === 'text-us/index.html' ? 'consentError' : 'consentHelp'}"><span>${service}</span>`), f + ' service');
    assert.ok(html.includes(`<span>${marketing}</span>`), f + ' marketing');
  }
});

test('the dormant Ohio form uses the carrier wording and is optional', () => {
  const form = read('ohio.html').match(/<form id="leadForm".*?<\/form>/s)[0];
  assert.match(form, /hidden inert/);
  assert.ok(words(form).includes('I agree to receive text messages from Beiling Agency about my quote, appointments and policy. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out, HELP for help. Consent is not a condition of purchase.'));
});

test('the SMS terms, privacy policy and terms name who is texted, and only those groups', () => {
  const main = f => words(read(f).match(/<main.*<\/main>/s)?.[0] ?? read(f));
  const sms = main('sms-terms/index.html');
  for (const line of ['Who gets these texts', 'People who ask for a quote on this website', 'People who apply to join our team', 'Existing clients', 'only after they agree',
    'Program name: Beiling Agency text messages.', 'Application and interview updates'])
    assert.ok(sms.includes(line), 'sms-terms: ' + line);
  const privacy = main('privacy/index.html');
  for (const line of ['people who apply to join our team', 'existing clients', 'If you apply to join our team,', 'only after they agree'])
    assert.ok(privacy.includes(line), 'privacy: ' + line);
  const terms = main('terms.html');
  for (const line of ['Program name: Beiling Agency text messages.', 'people who apply to join our team', 'existing clients', 'matt@beilingagency.com', 'Reply STOP', 'Reply HELP'])
    assert.ok(terms.includes(line), 'terms: ' + line);
  for (const text of [sms, privacy, terms]) assert.doesNotMatch(text, /purchased lead|bought lead|lead vendor/i);
  for (const f of ['sms-terms/index.html', 'privacy/index.html', 'terms.html']) assert.match(read(f), /Effective December 31, 2026/, f);
});
