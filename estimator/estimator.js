// Adds up a coverage range from the visitor's own numbers. No prices, and nothing is saved or sent.
const ESTIMATOR = (() => {
'use strict';
const LIMITS = { mortgage: [1000, 5000000], final: [1000, 100000], income: [0, 2000000], extra: [0, 250000], have: [0, 20000000] };
const YEARS = [1, 2, 3, 5, 10];
const DISCLAIMER = 'Educational estimate, not a quote or an offer of insurance. Actual coverage and prices depend on the insurer, your age, health and state, and require approval.';
const money = n => '$' + n.toLocaleString('en-US');

// "250000", "$250,000", "250,000.50" and "250k" work. Anything else is null, never a guess.
function parse(value) {
  const k = String(value ?? '').trim().match(/^\$?\s*(\d{1,4}(?:\.\d)?)k$/i);
  if (k) return Math.round(Number(k[1]) * 1000);
  const m = String(value ?? '').trim().match(/^\$?\s*(\d{1,12}|\d{1,3}(?:,\d{3}){1,3})(?:\.\d{1,2})?$/);
  return m ? Math.round(Number(m[0].replace(/[$,\s]/g, ''))) : null;
}

function estimate(input) {
  const errors = {}, goal = input.goal, home = goal === 'mortgage';
  if (!home && goal !== 'final') return { ok: false, errors: { goal: 'Choose what you want to cover.' } };
  const read = (key, limits, required) => {
    const blank = String(input[key] ?? '').trim() === '';
    if (blank && !required) return 0;
    const n = blank ? null : parse(input[key]), [low, high] = LIMITS[limits];
    if (n === null) errors[key] = 'Enter a dollar amount, like ' + (home ? '200,000' : '15,000') + '.';
    else if (n < low || n > high) errors[key] = 'Enter an amount from ' + money(low) + ' to ' + money(high) + '.';
    return n;
  };
  const amount = read('amount', goal, true), income = home ? read('income', 'income') : 0;
  const extra = read('extra', 'extra'), have = read('have', 'have'), years = home && income ? Number(input.years) : 0;
  if (years && !YEARS.includes(years) || Number.isNaN(years)) errors.years = 'Choose a number of years.';
  if (Object.keys(errors).length) return { ok: false, errors };

  const lines = [{ label: home ? 'Pay off the mortgage' : 'Final expense goal', amount }];
  if (income) lines.push({ label: 'Replace income for ' + years + (years === 1 ? ' year' : ' years'), amount: income * years });
  if (extra) lines.push({ label: home ? 'Funeral and final bills' : 'Other bills', amount: extra });
  if (have) lines.push({ label: 'Savings and insurance you already have', amount: -have });
  const total = amount + income * years + extra;
  const low = Math.max(0, amount - have), high = Math.max(0, total - have);

  // The ages and the $40,000 here follow price/quote.js.
  const notes = home ? ['Our price tool shows term life lasting up to 30 years through age 60, and up to 25 years through age 65. Compare that with the years left on your loan.',
    'After 65, a smaller whole life policy, sized to a few years of house payments, may be worth asking about.']
    : ['Final expense insurance is usually whole life, so it doesn’t end after a set number of years.'];
  if (!home && high > 40000) notes.push('From age 76, our price tool stops at $40,000 of whole life. A larger amount may be hard to find.');
  notes.push('Your age and tobacco use don’t change how much your family needs, but they do change the price.');
  if (have) notes.push('Check that the insurance you counted will still be there. Coverage through work usually ends with the job.');
  return { ok: true, goal, amount, lines, low, high, notes, price: home ? '#loan' : '#final' };
}
return { YEARS, LIMITS, DISCLAIMER, money, parse, estimate };
})();

if (typeof document !== 'undefined') (() => {
  'use strict';
  const box = document.querySelector('[data-estimator]');
  if (!box) return;
  // Resolve from this file's own address, so it works at any folder depth.
  const priceUrl = new URL('../price/', document.currentScript.src).href;
  const { YEARS, DISCLAIMER, money, parse, estimate } = ESTIMATOR;
  const amountField = (id, label, hint) => '<div class="est-f" data-f="' + id + '"><label class="field" for="est-' + id + '">' + label + '</label>' +
    '<input id="est-' + id + '" name="' + id + '" inputmode="decimal" maxlength="16" autocomplete="off" aria-describedby="est-' + id + '-hint est-' + id + '-err">' +
    '<p class="small" id="est-' + id + '-hint">' + hint + '</p><p class="est-err" id="est-' + id + '-err"></p></div>';
  const selectField = (id, label, options) => '<div class="est-f" data-f="' + id + '"><label class="field" for="est-' + id + '">' + label + '</label>' +
    '<select id="est-' + id + '" name="' + id + '" autocomplete="off" aria-describedby="est-' + id + '-err">' + options + '</select><p class="est-err" id="est-' + id + '-err"></p></div>';
  const option = (value, label, on) => '<option value="' + value + '"' + (on ? ' selected' : '') + '>' + label + '</option>';

  const form = document.createElement('form');
  form.className = 'est-form'; form.noValidate = true; form.autocomplete = 'off';
  form.innerHTML = '<fieldset class="est-goal"><legend>What do you want to cover?</legend>' +
    '<label><input type="radio" name="goal" value="mortgage" checked><span><b>The mortgage</b>Pay off the house, with room for income</span></label>' +
    '<label><input type="radio" name="goal" value="final"><span><b>Final expenses</b>A funeral and the last bills</span></label></fieldset>' +
    '<div class="est-grid">' + amountField('amount', '', '') +
    amountField('income', 'Yearly income to replace <span>(optional)</span>', 'Before taxes. Leave it blank to skip.') +
    selectField('years', 'For how many years?', YEARS.map(y => option(y, y === 1 ? '1 year' : y + ' years', y === 3)).join('')) +
    amountField('extra', '', '') +
    amountField('have', 'Savings and life insurance you have <span>(optional)</span>', 'Only count money set aside for this.') + '</div>' +
    '<button type="submit" class="go press">Show my estimate</button><p class="small est-stay">Your numbers stay on this page. Nothing is saved or sent.</p>';

  const out = document.createElement('div');
  out.className = 'est-out';
  out.innerHTML = '<div role="status" aria-live="polite" aria-atomic="true"><p class="est-k"></p><p class="est-n"></p><p class="est-say"></p></div>' +
    '<div class="est-more" hidden><dl></dl><ul class="est-notes"></ul>' +
    '<a class="go press" data-cta="estimator-price">See my price</a>' +
    '<a class="line press" data-cta="estimator-call" href="tel:+14704703871">Call 470-470-3871</a>' +
    '<a class="line press" data-cta="estimator-book" rel="noreferrer" href="https://calendar.google.com/calendar/appointments/schedules/AcZssZ2n1hwwm4mWhf7whaZnfbpcGF3cYUKf08p1NcJvCdDRt2KWlV45FBESVoDs8M8b5Y09usIkGmfC?gv=true">Pick a time</a>' +
    '<div class="ba-steps"><h3>What happens next</h3><ol><li><b>You reach our team, not a call center.</b> Matt or our assistant answers from 470-470-3871. An AI assistant may answer texts.</li><li><b>About 15 minutes.</b> A few health questions, then we compare prices from several insurers.</li><li><b>You decide.</b> Pick one or don’t. No cost, no pressure.</li></ol><p>We don’t sell your number or share it for marketing. We’re not connected to your mortgage lender or any government agency.</p></div>' +
    '<p class="small">Quotes come from Matt Beiling, licensed insurance agent, NPN 20440165.</p></div><p class="est-fine"></p>';
  const $ = q => out.querySelector(q), field = id => form.elements[id], row = id => form.querySelector('[data-f="' + id + '"]');
  let owe = '';
  $('.est-fine').textContent = DISCLAIMER;

  const label = (id, words, hint, optional) => {
    row(id).querySelector('label').innerHTML = words + (optional ? ' <span>(optional)</span>' : '');
    document.getElementById('est-' + id + '-hint').textContent = hint;
  };
  function fail(id, message) {
    row(id).querySelector('.est-err').textContent = message;
    if (message) field(id).setAttribute('aria-invalid', 'true'); else field(id).removeAttribute('aria-invalid');
  }
  // An old answer never sits beside new numbers.
  function clear() {
    $('.est-more').hidden = true; $('.est-n').textContent = ''; $('.est-say').textContent = '';
    $('.est-k').textContent = 'Fill in your numbers to see a range.';
  }
  function setGoal() {
    const home = field('goal').value === 'mortgage';
    label('amount', home ? 'What you still owe on the house' : 'Final expense goal', home ? 'Your lender’s payoff amount is best.' : 'What you’d like to leave for a funeral and final bills.');
    label('extra', home ? 'Funeral and final bills' : 'Other bills to cover', home ? 'Add these if savings won’t cover them.' : 'Medical bills or credit cards, for example.', true);
    row('income').hidden = row('years').hidden = !home;
    for (const f of form.querySelectorAll('[data-f]')) fail(f.dataset.f, '');
    clear();
  }
  // Show $200,000 while someone types 200000, with the cursor still after the same digit.
  function dollars(box) {
    if (!/^\$?\d[\d,]*$/.test(box.value)) return;
    const after = box.value.slice(box.selectionStart).replace(/\D/g, '').length, shown = money(Number(box.value.replace(/\D/g, '').slice(0, 11)));
    if (shown === box.value) return;
    let at = shown.length; for (let left = after; left && at > 1; at--) if (/\d/.test(shown[at - 1])) left--;
    box.value = shown; box.setSelectionRange(at, at);
  }
  form.addEventListener('focusout', e => { if (e.target.inputMode === 'decimal' && parse(e.target.value) !== null) e.target.value = money(parse(e.target.value)); });
  form.addEventListener('input', e => {
    if (e.target.inputMode === 'decimal') dollars(e.target);
    if (e.target.name === 'goal') { field('amount').value = ''; field('extra').value = ''; return setGoal(); }
    fail(e.target.name, ''); clear();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const result = estimate(Object.fromEntries(['goal', 'amount', 'income', 'years', 'extra', 'have'].map(id => [id, field(id).value])));
    for (const f of form.querySelectorAll('[data-f]')) fail(f.dataset.f, result.errors?.[f.dataset.f] || '');
    if (!result.ok) { clear(); return form.querySelector('[aria-invalid=true]')?.focus(); }
    const { low, high } = result, home = result.goal === 'mortgage';
    $('.est-k').textContent = 'Estimated coverage need';
    $('.est-n').textContent = low === high ? money(high) : money(low) + ' to ' + money(high);
    $('.est-say').textContent = high === 0 ? 'What you already have adds up to at least the amounts you entered. A policy review can check that it will still be there.'
      : low === high ? (result.lines.length > 1 ? 'That is what’s left of the ' + money(result.amount) + ' after what you already have.' : home ? 'Covering the full ' + money(result.amount) + ' loan.' : 'Covering your full ' + money(result.amount) + ' goal.') + ' Want to see what that costs?'
      : 'The low end covers only ' + (home ? 'the mortgage' : 'your final expense goal') + '. The high end covers everything you entered.' + (result.lines.some(l => l.amount < 0) ? ' Both subtract what you already have.' : '');
    $('dl').replaceChildren(...result.lines.map(line => {
      const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = line.label; dd.textContent = line.amount < 0 ? '−' + money(-line.amount) : money(line.amount); div.append(dt, dd); return div;
    }));
    $('.est-notes').replaceChildren(...result.notes.map(note => { const li = document.createElement('li'); li.textContent = note; return li; }));
    $('.go').href = priceUrl + result.price; owe = home ? '&owe=' + result.amount : '';
    $('.est-more').hidden = false;
    out.scrollIntoView({ block: 'nearest' });
  });
  // The balance goes along after the #, which browsers never send to a server. It is added on the tap, so it is not left in the page.
  $('.go').addEventListener('click', e => {
    if (!owe || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); location.assign(e.currentTarget.href + owe);
  });
  box.replaceChildren(form, out); setGoal();
  // Browsers can put old answers back after a Back button. Match the questions to them.
  addEventListener('pageshow', setGoal);
})();
