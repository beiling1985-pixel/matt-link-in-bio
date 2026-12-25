// Adds up a coverage range from the visitor's own numbers. No prices, and nothing is saved or sent.
const ESTIMATOR = (() => {
'use strict';
const LIMITS = { mortgage: [1000, 5000000], final: [1000, 100000], income: [0, 2000000], extra: [0, 250000], have: [0, 20000000] };
const YEARS = [1, 2, 3, 5, 10];
// The age groups follow the longest terms and largest whole life amounts in price/quote.js.
const AGES = { '18-39': '18 to 39', '40-49': '40 to 49', '50-60': '50 to 60', '61-65': '61 to 65', '66-75': '66 to 75', '76-85': '76 to 85' };
const DISCLAIMER = 'Educational estimate, not a quote or an offer of insurance. Actual coverage and prices depend on the insurer, your age, health and state, and require approval.';
const money = n => '$' + n.toLocaleString('en-US');

// "250000", "$250,000" and "250,000.50" work. Anything else is null, never a guess.
function parse(value) {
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
  if (!Object.hasOwn(AGES, input.age)) errors.age = 'Choose your age group.';
  if (!['no', 'yes'].includes(input.tobacco)) errors.tobacco = 'Choose yes or no.';
  if (Object.keys(errors).length) return { ok: false, errors };

  const lines = [{ label: home ? 'Pay off the mortgage' : 'Final expense goal', amount }];
  if (income) lines.push({ label: 'Replace income for ' + years + (years === 1 ? ' year' : ' years'), amount: income * years });
  if (extra) lines.push({ label: home ? 'Funeral and final bills' : 'Other bills', amount: extra });
  if (have) lines.push({ label: 'Savings and insurance you already have', amount: -have });
  const total = amount + income * years + extra;
  const low = Math.max(0, amount - have), high = Math.max(0, total - have);

  const notes = [], old = ['66-75', '76-85'].includes(input.age);
  if (home) notes.push(old ? 'Our price tool doesn’t show term life prices after age 65. A smaller whole life policy, sized to a few years of house payments, may be worth asking about.'
    : input.age === '61-65' ? 'At your age, our price tool shows term life lasting up to 25 years. Compare that with the years left on your loan.'
    : 'At your age, our price tool shows term life lasting up to 30 years. Compare that with the years left on your loan.');
  else {
    notes.push('Final expense insurance is usually whole life, so it doesn’t end after a set number of years.');
    if (input.age === '76-85' && high > 40000) notes.push('At your age, our price tool stops at $40,000 of whole life. A larger amount may be hard to find.');
  }
  notes.push(input.tobacco === 'yes' ? 'Tobacco doesn’t change how much your family needs, but it usually raises the price. Insurers define tobacco use in different ways, so tell us what you use.'
    : 'Not using tobacco doesn’t change how much your family needs, but it usually lowers the price.');
  if (have) notes.push('Check that the insurance you counted will still be there. Coverage through work usually ends with the job.');
  return { ok: true, goal, lines, low, high, notes, price: home ? (old ? '#pay' : '#loan') : '#final' };
}
return { AGES, YEARS, LIMITS, DISCLAIMER, money, parse, estimate };
})();

if (typeof document !== 'undefined') (() => {
  'use strict';
  const box = document.querySelector('[data-estimator]');
  if (!box) return;
  // Resolve from this file's own address, so it works at any folder depth.
  const priceUrl = new URL('../price/', document.currentScript.src).href;
  const { AGES, YEARS, DISCLAIMER, money, estimate } = ESTIMATOR;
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
    selectField('age', 'Your age', option('', 'Choose one', true) + Object.entries(AGES).map(([v, l]) => option(v, l)).join('')) +
    selectField('tobacco', 'Do you use tobacco or nicotine?', option('', 'Choose one', true) + option('no', 'No') + option('yes', 'Yes')) +
    amountField('income', 'Yearly income to replace <span>(optional)</span>', 'Before taxes. Leave it blank to skip.') +
    selectField('years', 'For how many years?', YEARS.map(y => option(y, y === 1 ? '1 year' : y + ' years', y === 3)).join('')) +
    amountField('extra', '', '') +
    amountField('have', 'Savings and life insurance you have <span>(optional)</span>', 'Only count money set aside for this.') + '</div>' +
    '<button type="submit" class="go press">Show my estimate</button><p class="small est-stay">Your numbers stay on this page. Nothing is saved or sent.</p>';

  const out = document.createElement('div');
  out.className = 'est-out';
  out.innerHTML = '<div role="status" aria-live="polite" aria-atomic="true"><p class="est-k"></p><p class="est-n"></p><p class="est-say"></p></div>' +
    '<div class="est-more" hidden><dl></dl><ul class="est-notes"></ul>' +
    '<a class="go press" data-cta="estimator-call" href="tel:+14704703871">Call for a licensed quote: 470-470-3871</a>' +
    '<a class="line press" data-cta="estimator-price">See price ranges first</a>' +
    '<p class="small">Quotes come from Matt Beiling, licensed insurance agent, NPN 20440165.</p></div><p class="est-fine"></p>';
  const $ = q => out.querySelector(q), field = id => form.elements[id], row = id => form.querySelector('[data-f="' + id + '"]');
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
  form.addEventListener('input', e => {
    if (e.target.name === 'goal') { field('amount').value = ''; field('extra').value = ''; return setGoal(); }
    fail(e.target.name, ''); clear();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const result = estimate(Object.fromEntries(['goal', 'amount', 'age', 'tobacco', 'income', 'years', 'extra', 'have'].map(id => [id, field(id).value])));
    for (const f of form.querySelectorAll('[data-f]')) fail(f.dataset.f, result.errors?.[f.dataset.f] || '');
    if (!result.ok) { clear(); return form.querySelector('[aria-invalid=true]')?.focus(); }
    const { low, high } = result, home = result.goal === 'mortgage';
    $('.est-k').textContent = 'Estimated coverage need';
    $('.est-n').textContent = low === high ? money(high) : money(low) + ' to ' + money(high);
    $('.est-say').textContent = high === 0 ? 'What you already have adds up to at least the amounts you entered. A policy review can check that it will still be there.'
      : low === high ? 'That is the amount you entered' + (result.lines.length > 1 ? ', after what you already have.' : '.')
      : 'The low end covers only ' + (home ? 'the mortgage' : 'your final expense goal') + '. The high end covers everything you entered.' + (result.lines.some(l => l.amount < 0) ? ' Both subtract what you already have.' : '');
    $('dl').replaceChildren(...result.lines.map(line => {
      const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = line.label; dd.textContent = line.amount < 0 ? '−' + money(-line.amount) : money(line.amount); div.append(dt, dd); return div;
    }));
    $('.est-notes').replaceChildren(...result.notes.map(note => { const li = document.createElement('li'); li.textContent = note; return li; }));
    $('.line').href = priceUrl + result.price;
    $('.est-more').hidden = false;
    out.scrollIntoView({ block: 'nearest' });
  });
  box.replaceChildren(form, out); setGoal();
  // Browsers can put old answers back after a Back button. Match the questions to them.
  addEventListener('pageshow', setGoal);
})();
