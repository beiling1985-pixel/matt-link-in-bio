import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const endpoint = 'https://icl-agent-api.onrender.com/v1/public/web-quote-intake';
const pages = { mortgage: 'mortgage-quote', final: 'final-expense-quote', text_us: 'text-us', price: 'price' };
// SITE_CONSENT from agent-service/src/web-quote-intake.js (blob 72751e385aa6ed55f4335be3beed4423c353c8c1).
const hashes = {
  service: 'cb3ed50dd4cac6f41d1e64807e81ad4f39765366e5a208689ee2c8e5135b66e2',
  marketing: '1edb970cd6224407d665b8be68a6dc9103f8a373a8dc9c1cb0e8c7313e8a4d7d'
};
const contact = { name: 'Jane Doe', phone: '330-555-0100', state: 'OH' };
const selection = {
  mortgage: { amount: '$200,000 to $299,999', age: '40 to 49' },
  final: { amount: '$15,000', age: '65 to 69' },
  text_us: { interest: 'Policy Review' },
  price: { amount: '75%', age: 45, price_context: { goal: 'covering three quarters of my mortgage', range: '$41–$63', years: 20 } }
};

function visit(kind, options = {}) {
  const html = read(pages[kind] + '/index.html');
  const elements = { company: { value: '' } };
  for (const [, key, label] of html.matchAll(/name="consent_(service|marketing)"[^>]*><span>(.*?)<\/span>/gs)) {
    elements['consent_' + key] = { nextElementSibling: { textContent: label.replaceAll('&amp;', '&') } };
  }
  const requests = [], nodes = {};
  const context = {
    document: { getElementById: key => nodes[key] ??= { hidden: true, focus() {}, addEventListener() {} } },
    location: { pathname: '/' + pages[kind] + '/' },
    crypto: webcrypto, TextEncoder, AbortController, setTimeout, clearTimeout,
    sessionStorage: { getItem: () => JSON.stringify({ utm_source: 'tiktok-bio', landing_path: '/price/' }) },
    fetch: async (url, init) => {
      requests.push({ url, ...init, body: JSON.parse(init.body) });
      return { status: 200, json: async () => ({ ok: true, ref: 'WQ-7K3F9' }) };
    }, ...options.globals
  };
  const source = read('quote-submit.js');
  const script = options.disabled ? source : source.replace('const ENABLED = false;', 'const ENABLED = true;');
  const api = runInNewContext(script + '\nQUOTE_SUBMIT', context);
  const input = { ...contact, ...selection[kind], service: true, marketing: false };
  const form = { elements };
  return { api, input, form, requests, nodes, send: () => api.send(kind, input, form) };
}

for (const [kind, dir] of Object.entries(pages)) {
  test(dir + ' allows intake, masks the form and includes the honeypot', () => {
    const html = read(dir + '/index.html');
    assert.ok(html.includes('quote-submit.js'));
    assert.ok(html.match(/connect-src ([^;]+)/)[1].split(' ').includes(endpoint));
    assert.match(html, /<form [^>]*data-clarity-mask="true"[^>]*>\s*<input type="text" name="company" tabindex="-1" autocomplete="off" aria-hidden="true" hidden>/);
    assert.match(html, /id="quoteSent"[^>]*hidden/);
  });

  test(dir + ' sends only the contract fields with live disclosure hashes', async () => {
    const v = visit(kind);
    Object.assign(v.input, { health: 'good', tobacco: 'N', sex: 'F' });
    v.form.elements.company.value = 'trap';
    assert.ok((await v.send()).ok);
    const req = v.requests[0];
    assert.equal(req.url, endpoint);
    assert.equal(req.method, 'POST');
    assert.equal(req.headers['Content-Type'], 'application/json');
    assert.equal(req.credentials, 'omit');
    assert.equal(req.redirect, 'error');
    assert.equal(req.cache, 'no-store');
    assert.equal(req.referrerPolicy, 'strict-origin');
    const { submission_id, elapsed_ms, consent, ...payload } = req.body;
    assert.match(submission_id, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    assert.ok(Number.isInteger(elapsed_ms) && elapsed_ms >= 0);
    assert.deepEqual(payload, {
      v: 1, kind, ...contact, amount: null, age: null, interest: null, price_context: null, ...selection[kind],
      company: 'trap', turnstile_token: null, attribution: { utm_source: 'tiktok-bio', landing_path: '/price/', page: '/' + dir + '/' }
    });
    assert.equal(new Date(consent.client_at).toISOString(), consent.client_at);
    for (const key of ['service', 'marketing']) {
      assert.equal(consent[key], v.input[key]);
      assert.equal(consent[key + '_version'], 'site-' + key + '-v1-2026-12-26');
      assert.equal(consent[key + '_text_sha256'], hashes[key]);
    }
    v.input.service = false;
    v.input.marketing = true;
    await v.send();
    assert.equal(v.requests[1].body.submission_id, submission_id);
    assert.equal(v.requests[1].body.consent.service, false);
    assert.equal(v.requests[1].body.consent.marketing, true);
  });
}

test('disabled by default, missing crypto or failed hashing never transmits a quote', async () => {
  for (const options of [{ disabled: true }, { globals: { crypto: null } }, { globals: { TextEncoder: null } }]) {
    const v = visit('mortgage', options);
    assert.equal((await v.send()).fallback, true);
    assert.equal(v.requests.length, 0);
  }
});

test('offline, unexpected replies and service errors restore the button and select manual delivery', async () => {
  for (const status of [0, 200, 400, 403, 413, 415, 429, 500, 502, 503]) {
    const v = visit('final', { globals: { fetch: async () => {
      if (!status) throw Error('offline');
      return { status, json: async () => ({ ok: status === 200 }) };
    } } });
    const button = { textContent: 'Continue' };
    const result = await v.api.submit('final', v.input, v.form, button, {});
    assert.equal(result, false);
    assert.equal(v.nodes.deliveryHelp.hidden, false);
    assert.equal(button.disabled, false);
    assert.equal(button.textContent, 'Continue');
  }
});

test('a six-second timeout aborts the request and allows manual delivery', async () => {
  let delay;
  const v = visit('mortgage', { globals: {
    setTimeout(fn, ms) { delay = ms; return setTimeout(fn, 5); },
    fetch: (_, { signal }) => new Promise((resolve, reject) => {
      signal.throwIfAborted();
      signal.addEventListener('abort', () => reject(signal.reason));
    })
  } });
  assert.equal((await v.send()).fallback, true);
  assert.equal(delay, 6000);
});

test('correctable API errors stay on the form and focus the field', async () => {
  const v = visit('price', { globals: { fetch: async () => ({ status: 400, json: async () => ({ errors: { phone: 'Try again' } }) }) } });
  let focused, message;
  const field = { phone: { focus() { focused = true; } } };
  assert.ok(await v.api.submit('price', v.input, v.form, {}, field, (_, text) => { message = text; }));
  assert.ok(focused);
  assert.equal(message, 'Try again');
  assert.ok(!v.form.hidden);
});

test('quote errors are unchanged and only text opt-in needs a checked box', () => {
  const [q, t] = runInNewContext(read('text-us/text-us.js') + '\n' + read('quote-request.js') + '\n[QUOTE_REQUEST, TEXT_OPT_IN]');
  for (const kind of ['mortgage', 'final']) {
    assert.deepEqual(JSON.parse(JSON.stringify(q.check(kind, {}).errors)), {
      name: 'Enter your name.', phone: 'Enter a 10-digit US mobile number, like 330-555-0100.', state: 'Choose your state.',
      amount: kind === 'final' ? 'Choose a coverage goal.' : 'Choose your mortgage balance range.', age: 'Choose your age range.'
    });
    assert.ok(q.check(kind, { ...contact, ...selection[kind] }).ok);
  }
  assert.ok(q.checkPrice({ ...contact, ...selection.price }).ok);
  assert.match(t.check({ ...contact, ...selection.text_us }).errors.consent, /at least one box/);
});

test('first touch keeps only clean tags, paths and time across navigation', () => {
  const data = new Map();
  const ctx = {
    URL, URLSearchParams, window: {}, sessionStorage: { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) },
    location: new URL('https://beilingagency.com/price/?utm_source=TikTok-Bio&utm_medium=social&utm_campaign=bio&utm_content=ad&utm_term=bad@tag'),
    document: { referrer: 'https://example.org/path?private=1#fragment', body: { dataset: {} }, querySelector: () => null, querySelectorAll: () => [] }
  };
  runInNewContext(read('find.js'), ctx);
  ctx.location = new URL('https://beilingagency.com/mortgage-quote/');
  runInNewContext(read('find.js'), ctx);
  const { first_seen_at, ...attr } = JSON.parse(data.get('ba:attr:v1'));
  assert.ok(Date.parse(first_seen_at));
  assert.deepEqual(attr, { utm_source: 'tiktok-bio', utm_medium: 'social', utm_campaign: 'bio', utm_content: 'ad', utm_term: null, landing_path: '/price/', referrer: 'https://example.org/path' });
});

test('homepage has no quote form and cannot submit or transmit one', () => {
  const html = read('index.html'), csp = html.match(/Content-Security-Policy" content="([^"]*)"/)[1];
  assert.doesNotMatch(html, /quote-submit\.js|quote-request\.js|web-quote-intake/);
  assert.doesNotMatch(html, /<(?:form|select|textarea)\b/);
  // The only inputs are the coverage planner's slider and savings box: no name, nothing personal, and the planner
  // (brand.js) has no way to send anything. Everything else on the page stays input-free.
  const planner = html.match(/<section id="explore"[^]*?<\/section>/)[0];
  assert.doesNotMatch(html.replace(planner, ''), /<input\b/);
  const inputs = planner.match(/<input\b[^>]*>/g);
  assert.equal(inputs.length, 3);
  for (const input of inputs) { assert.doesNotMatch(input, /\sname=/); assert.match(input, /type="(?:range|text)"/); assert.match(input, /id="(?:amount|years|existing)"/); }
  assert.doesNotMatch(read('brand.js'), /fetch\(|sendBeacon|XMLHttpRequest|localStorage|\.submit\(|FormData/);
  assert.match(csp, /form-action 'none'/);
  assert.doesNotMatch(read('home-motion.js'), /fetch\(|sendBeacon|XMLHttpRequest|localStorage|sessionStorage/);
});

test('repeat taps send once and after-hours confirmation includes the reference and opening time', async () => {
  let count = 0;
  const v = visit('mortgage', { globals: { fetch: async () => {
    count++;
    return { status: 200, json: async () => ({ ok: true, ref: 'WQ-7K3F9', next: 'call_at_open', opensAt: 'Monday at 8:00 AM your time' }) };
  } } });
  const button = { textContent: 'Continue' };
  const submit = () => v.api.submit('mortgage', v.input, v.form, button, {});
  const first = submit();
  assert.equal(button.textContent, 'Sending…');
  assert.equal(button.disabled, true);
  await Promise.all([first, submit()]);
  assert.equal(count, 1);
  assert.equal(v.form.hidden, true);
  assert.equal(v.nodes.quoteSent.hidden, false);
  assert.match(v.nodes.sentTitle.textContent, /Got it, Jane/);
  assert.match(v.nodes.sentInfo.textContent, /Monday at 8:00 AM your time.*WQ-7K3F9/);
  assert.match(decodeURIComponent(v.nodes.sentText.href), /Ref WQ-7K3F9/);
});
