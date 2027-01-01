// Set to true and redeploy only after Matt enables the intake service.
// With this off, Continue goes directly to the original editable message.
const QUOTE_SUBMIT = (() => {
  'use strict';
  const ENABLED = false;
  const endpoint = 'https://icl-agent-api.onrender.com/v1/public/web-quote-intake';
  const started = Date.now();
  let id;
  try { if (ENABLED) id = crypto.randomUUID(); } catch { /* use manual delivery */ }

  function attribution() {
    let first;
    try { first = JSON.parse(sessionStorage.getItem('ba:attr:v1')); } catch { /* storage unavailable */ }
    return { ...first, page: location.pathname.slice(0, 200) };
  }

  async function hash(box) {
    const text = box.nextElementSibling.textContent.replace(/\s+/g, ' ').trim();
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async function send(kind, input, form) {
    if (!ENABLED || !id) return { fallback: true };
    let timer;
    try {
      const { name, phone, state, amount = null, age = null, interest = null, price_context = null } = input;
      const { company, consent_service, consent_marketing } = form.elements;
      const body = {
        v: 1, submission_id: id, kind, name, phone, state, amount, age, interest, price_context,
        company: company.value, elapsed_ms: Date.now() - started, turnstile_token: null,
        attribution: attribution(),
        consent: {
          service: input.service === true, marketing: input.marketing === true,
          service_version: 'site-service-v1-2026-12-26', marketing_version: 'site-marketing-v1-2026-12-26',
          client_at: new Date().toISOString()
        }
      };
      const controller = new AbortController();
      timer = setTimeout(() => controller.abort(), 6000);
      [body.consent.service_text_sha256, body.consent.marketing_text_sha256] =
        await Promise.all([hash(consent_service), hash(consent_marketing)]);
      const response = await fetch(endpoint, {
        method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'strict-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal
      });
      const data = await response.json();
      if (response.status === 200 && data.ok === true && /^WQ-[A-Z0-9]{5}$/.test(data.ref)) return data;
      if (response.status === 400 && data.errors) return { errors: data.errors };
    } catch { /* includes offline, missing browser APIs and unreadable responses */ }
    finally { clearTimeout(timer); }
    return { fallback: true };
  }

  async function submit(kind, input, form, button, field, mark, apple) {
    if (button.disabled) return true;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Sending…';
    try {
      const sent = await send(kind, input, form);
      const first = Object.keys(field).find(key => sent.errors?.[key]);
      if (first) {
        for (const key of Object.keys(field)) mark(key, sent.errors[key]);
        field[first].focus();
        return true;
      }
      const $ = id => document.getElementById(id);
      if (!sent.ok) {
        $('deliveryHelp').hidden = false;
        $('manualHelp').hidden = true;
        if (kind === 'text_us') $('sendText').textContent = 'Send by text';
        return false;
      }
      const name = sent.firstName || input.name.trim().split(/\s+/)[0];
      $('sentTitle').textContent = 'Got it, ' + name + '. Matt has your request.';
      const call = sent.next === 'call_at_open' && sent.opensAt ? sent.opensAt :
        'from 470-470-3871, usually within a few minutes during the day (8 AM to 8:30 PM your time)';
      $('sentInfo').textContent = "He'll call you " + call + '. Your reference is ' + sent.ref + '.';
      const sms = $('sentText');
      $('sentCall').textContent = 'Call Matt now';
      sms.textContent = 'Text our team';
      sms.href = 'sms:+14704703871' + (apple ? '&' : '?') + 'body=' +
        encodeURIComponent('Hi Beiling Agency, I just sent the quote form. Ref ' + sent.ref + '.');
      sms.addEventListener('click', event => event.stopPropagation());
      $('quoteSent').hidden = false;
      form.hidden = true;
      $('sentTitle').focus();
      return true;
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  if (ENABLED) {
    const price = document.getElementById('priceDelivery');
    if (price) price.textContent = 'Get my exact price sends your contact details, age and selected estimate to Matt.';
    const intro = document.getElementById('deliveryIntro');
    if (intro) intro.textContent = 'Continue sends your request to Matt. If the form can’t connect, you can send it by text or email.';
  }
  return { enabled: ENABLED, send, submit };
})();
