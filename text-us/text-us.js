const TEXT_OPT_IN = (() => {
'use strict';
const STATES = { OH: 'Ohio', GA: 'Georgia', NC: 'North Carolina', SC: 'South Carolina', TN: 'Tennessee', KY: 'Kentucky', IN: 'Indiana', MI: 'Michigan', WI: 'Wisconsin', TX: 'Texas' };
const INTERESTS = ['Mortgage Protection', 'Final Expense', 'Term Life', 'Policy Review'];

// Any common way of typing a US number works. Anything else is null, never a guess.
function phone(value) {
  const raw = String(value ?? '').trim();
  if (!/^[+\d\s().-]+$/.test(raw)) return null;
  const m = raw.replace(/\D/g, '').match(/^1?([2-9]\d{2})([2-9]\d{2})(\d{4})$/);
  return m ? m.slice(1).join('-') : null;
}

function contact(input) {
  const errors = {}, name = String(input.name ?? '').replace(/\s+/g, ' ').trim(), number = phone(input.phone);
  if (!/\p{L}/u.test(name) || name.length > 80) errors.name = 'Enter your name.';
  if (!number) errors.phone = 'Enter a 10-digit US mobile number, like 330-555-0100.';
  if (!Object.hasOwn(STATES, input.state)) errors.state = 'Choose your state.';
  return { errors, name, number };
}

function check(input) {
  const { errors, name, number } = contact(input);
  if (!INTERESTS.includes(input.interest)) errors.interest = 'Choose what you’d like to talk about.';
  // Each consent stands alone, so neither box is ever forced. With neither, there is nothing to opt in to.
  if (input.service !== true && input.marketing !== true) errors.consent = 'Check at least one box to get texts from us. If you’d rather not, you can call us instead.';
  if (Object.keys(errors).length) return { ok: false, errors };
  const yes = on => on === true ? 'YES' : 'NO';
  return { ok: true, name, message: 'Hi Beiling Agency, this is ' + name + '. I filled out the opt-in form at beilingagency.com/text-us/.\n' +
    'Mobile: ' + number + '\nState: ' + STATES[input.state] + '\nInterest: ' + input.interest + '\n' +
    'I agree to appointment reminder, policy service and quote follow-up texts: ' + yes(input.service) + '\n' +
    'I agree to optional coverage tips and check-in texts: ' + yes(input.marketing) };
}
return { STATES, INTERESTS, phone, contact, check };
})();

if (typeof document !== 'undefined') (() => {
  'use strict';
  const $ = id => document.getElementById(id), form = $('optIn'), done = $('optInDone');
  if (!form || !done) return;
  const send = $('sendText'), mail = $('sendEmail'), say = $('copyStatus');
  const smsTo = send.href.split('?')[0], mailTo = mail.href.split('?')[0];
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const field = { name: $('oiName'), phone: $('oiPhone'), state: $('oiState'), interest: $('oiInterest'), consent: $('oiService') };
  const boxes = [$('oiService'), $('oiMarketing')];

  function mark(key, text) {
    $(key + 'Error').textContent = text || '';
    for (const el of key === 'consent' ? boxes : [field[key]]) text ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
  }
  for (const key of Object.keys(field)) for (const el of key === 'consent' ? boxes : [field[key]]) el.addEventListener('input', () => mark(key));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const input = { name: field.name.value, phone: field.phone.value, state: field.state.value, interest: field.interest.value, service: boxes[0].checked, marketing: boxes[1].checked };
    const result = TEXT_OPT_IN.check(input);
    for (const key of Object.keys(field)) mark(key, result.errors?.[key]);
    if (!result.ok) return field[Object.keys(field).find(key => result.errors[key])].focus();
    if (typeof QUOTE_SUBMIT !== 'undefined' && QUOTE_SUBMIT.enabled) {
      if (await QUOTE_SUBMIT.submit('text_us', input, form, $('optInButton'), field, mark, apple)) return;
    }
    showFallback(result.message);
  });

  function showFallback(message) {
    const body = encodeURIComponent(message);
    $('optInMessage').textContent = message;
    send.href = smsTo + (apple ? '&' : '?') + 'body=' + body;
    mail.href = mailTo + '?subject=' + encodeURIComponent('Text message opt-in') + '&body=' + body;
    say.textContent = '';
    form.hidden = true; done.hidden = false; $('optInTitle').focus();
  }
  // These links already carry the visitor's own message, so the site's contact chooser must not replace it.
  for (const link of [send, mail]) link.addEventListener('click', event => event.stopPropagation());
  $('copyOptIn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('optInMessage').textContent); say.textContent = 'Copied.'; }
    catch { say.textContent = 'Couldn’t copy. Select the message above instead.'; }
  });
  $('editOptIn').addEventListener('click', () => { done.hidden = true; form.hidden = false; field.name.focus(); });
  $('optInButton').disabled = false;
})();
