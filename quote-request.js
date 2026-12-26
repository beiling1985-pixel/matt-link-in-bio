// Load text-us/text-us.js first. The phone rules and licensed states come from there, so all four forms agree.
const QUOTE_REQUEST = (() => {
'use strict';
const KINDS = {
  mortgage: { want: 'a mortgage protection quote', page: 'beilingagency.com/mortgage-quote/', label: 'Mortgage balance', subject: 'Mortgage protection quote request', missing: 'Choose your mortgage balance range.',
    amounts: ['Under $100,000', '$100,000 to $199,999', '$200,000 to $299,999', '$300,000 to $399,999', '$400,000 to $499,999', '$500,000 or more', 'Not sure'],
    ages: ['18 to 29', '30 to 39', '40 to 49', '50 to 59', '60 to 69', '70 or older'] },
  final: { want: 'a final expense quote', page: 'beilingagency.com/final-expense-quote/', label: 'Coverage goal', subject: 'Final expense quote request', missing: 'Choose a coverage goal.',
    amounts: ['$5,000', '$10,000', '$15,000', '$20,000', '$25,000', '$30,000', '$35,000', 'Not sure'],
    ages: ['Under 50', '50 to 59', '60 to 64', '65 to 69', '70 to 74', '75 to 79', '80 to 85', 'Over 85'] }
};

function check(kind, input) {
  const { want, page, label, missing, amounts, ages } = KINDS[kind], { STATES, phone } = TEXT_OPT_IN;
  const errors = {}, name = String(input.name ?? '').replace(/\s+/g, ' ').trim(), number = phone(input.phone);
  if (!/\p{L}/u.test(name) || name.length > 80) errors.name = 'Enter your name.';
  if (!number) errors.phone = 'Enter a 10-digit US mobile number, like 330-555-0100.';
  if (!Object.hasOwn(STATES, input.state)) errors.state = 'Choose your state.';
  if (!amounts.includes(input.amount)) errors.amount = missing;
  if (!ages.includes(input.age)) errors.age = 'Choose your age range.';
  if (Object.keys(errors).length) return { ok: false, errors };
  // Consent is never a condition of a quote, so neither box can hold up the form. The message records each choice.
  const yes = on => on === true ? 'YES' : 'NO';
  return { ok: true, message: 'Hi Beiling Agency, this is ' + name + '. I’d like ' + want + '. I filled out the form at ' + page + '.\n' +
    'Mobile: ' + number + '\nState: ' + STATES[input.state] + '\n' + label + ': ' + input.amount + '\nAge range: ' + input.age + '\n' +
    'I agree to appointment reminder, policy service and quote follow-up texts: ' + yes(input.service) + '\n' +
    'I agree to optional coverage tips and check-in texts: ' + yes(input.marketing) };
}
function checkPrice(input) {
  const { errors, name, number } = TEXT_OPT_IN.contact(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  const { goal } = input.price_context;
  return { ok: true, message: 'Hi Beiling Agency, this is ' + name + '. I used your price tool. Can you get me an exact price for ' + goal + '?\n' +
    'Mobile: ' + number + '\nState: ' + TEXT_OPT_IN.STATES[input.state] + '\n' +
    'I agree to appointment reminder, policy service and quote follow-up texts: ' + (input.service ? 'YES' : 'NO') + '\n' +
    'I agree to optional coverage tips and check-in texts: ' + (input.marketing ? 'YES' : 'NO') };
}
return { KINDS, check, checkPrice };
})();

if (typeof document !== 'undefined') (() => {
  'use strict';
  const $ = id => document.getElementById(id), form = $('quoteForm'), done = $('quoteDone');
  if (!form || !done) return;
  const kind = form.dataset.quote, send = $('sendText'), mail = $('sendEmail'), say = $('copyStatus');
  const smsTo = send.href.split('?')[0], mailTo = mail.href.split('?')[0];
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const field = { name: $('qrName'), phone: $('qrPhone'), state: $('qrState') };
  if (kind !== 'price') Object.assign(field, { amount: $('qrAmount'), age: $('qrAge') });

  function mark(key, text) {
    $(key + 'Error').textContent = text || '';
    text ? field[key].setAttribute('aria-invalid', 'true') : field[key].removeAttribute('aria-invalid');
  }
  for (const key of Object.keys(field)) field[key].addEventListener('input', () => mark(key));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const input = { service: $('qrService').checked, marketing: $('qrMarketing').checked };
    for (const key of Object.keys(field)) input[key] = field[key].value;
    if (kind === 'price') Object.assign(input, form.priceSelection);
    const result = kind === 'price' ? QUOTE_REQUEST.checkPrice(input) : QUOTE_REQUEST.check(kind, input);
    for (const key of Object.keys(field)) mark(key, result.errors?.[key]);
    if (!result.ok) return field[Object.keys(field).find(key => result.errors[key])].focus();
    if (typeof QUOTE_SUBMIT !== 'undefined' && QUOTE_SUBMIT.enabled) {
      if (await QUOTE_SUBMIT.submit(kind, input, form, $('quoteButton'), field, mark, apple)) return;
    }
    showFallback(result.message);
  });

  function showFallback(message) {
    const body = encodeURIComponent(message);
    $('quoteMessage').textContent = message;
    send.href = smsTo + (apple ? '&' : '?') + 'body=' + body;
    mail.href = mailTo + '?subject=' + encodeURIComponent(kind === 'price' ? 'Exact price request' : QUOTE_REQUEST.KINDS[kind].subject) + '&body=' + body;
    say.textContent = '';
    form.hidden = true; done.hidden = false; $('quoteTitle').focus();
  }
  // These links already carry the visitor's own message, so the site's contact chooser must not replace it.
  for (const link of [send, mail]) link.addEventListener('click', event => event.stopPropagation());
  $('copyQuote').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('quoteMessage').textContent); say.textContent = 'Copied.'; }
    catch { say.textContent = 'Couldn’t copy. Select the message above instead.'; }
  });
  $('editQuote').addEventListener('click', () => { done.hidden = true; form.hidden = false; field.name.focus(); });
  $('quoteButton').disabled = false;
})();
