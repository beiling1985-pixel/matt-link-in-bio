// The mortgage price page: one question at a time, then the lights come on with a price.
// Health, sex and tobacco answers stay in this tab.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
  const money = n => '$' + Math.round(n).toLocaleString('en-US'), span = r => money(r[0]) + '–' + money(r[1]);
  const digits = s => Number(String(s).replace(/\D/g, ''));
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), touch = matchMedia('(pointer:coarse)');
  const EASE = 'cubic-bezier(.23,1,.32,1)', tool = $('tool');
  const toTop = () => scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });

  // ---------- the questions
  const ASK = {
    goal: { q: 'What should the insurance pay for?', pick: [
      ['pay', 'House payments', 'Whole life insurance for 1, 2 or 3 years of them'],
      ['loan', 'The mortgage', 'Term life insurance to pay off half, 75% or all of it'],
      ['other', 'Something else', 'Funeral costs, family income or a policy you have']] },
    other: { q: 'What do you need help with?', pick: [
      ['final', 'Funeral and final bills', 'Whole life, $10,000 to $25,000'],
      ['family', 'Money for my family', 'Term life, $100,000 to $500,000'],
      ['review', 'A policy I already have', 'Our team reviews it with you for free']] },
    term: { q: 'How many years should it last?', hint: 'Until the kids are grown is a good place to start.', across: true, pick: [['15', '15'], ['20', '20'], ['25', '25'], ['30', '30']] },
    payment: { q: 'What’s your monthly house payment?', hint: 'Drag, tap or type. A close guess is fine.', far: 'This covers payments from $200 to $10,000.',
      amount: { min: 200, max: 10000, low: 500, high: 4500, step: 50 } },
    owed: { q: 'About how much do you still owe on the house?', hint: 'Drag, tap or type. A close guess is fine.', far: 'This covers loans from $25,000 to $1,000,000.',
      amount: { min: 25000, max: 1000000, low: 50000, high: 600000, step: 5000 } },
    years: { q: 'How many years are left on the loan?', across: true, pick: [['15', '15 or less'], ['20', '20'], ['25', '25'], ['30', '30']] },
    age: { q: 'How old are you?', hint: 'Age moves the price more than anything else.', far: 'This covers ages 18 to 85.', number: { min: 18, max: 85 } },
    sex: { q: 'Are you a woman or a man?', hint: 'Insurers charge them different prices.', across: true, pick: [['F', 'Woman'], ['M', 'Man']] },
    tobacco: { q: 'Any tobacco or nicotine in the last 12 months?', hint: 'Vaping counts.', across: true, pick: [['N', 'No'], ['T', 'Yes']] },
    health: { q: 'How’s your health?', pick: [
      ['good', 'Good', 'Few or no medications'],
      ['some', 'Okay', 'Blood pressure, cholesterol or type 2 diabetes'],
      ['major', 'Not great', 'Heart attack, stroke, cancer or COPD']] }
  };
  const PATH = {
    pay: ['goal', 'payment', 'age', 'sex', 'tobacco', 'health'],
    loan: ['goal', 'owed', 'years', 'age', 'sex', 'tobacco', 'health'],
    final: ['goal', 'other', 'age', 'sex', 'tobacco', 'health'],
    family: ['goal', 'other', 'term', 'age', 'sex', 'tobacco', 'health']
  };
  const NEEDS = { pay: ['payment'], loan: ['owed', 'years'], final: [], family: ['term'] };   // beyond age, sex, tobacco and health
  const OTHERWISE = { loan: 'pay', family: 'final' };   // what to show when term is not sold to someone
  const me = { goal: '', other: '', payment: 1600, owed: 200000, years: '', term: '', age: '', sex: '', tobacco: '', health: '' }, done = new Set();
  // edit: one answer being changed from the price. extra: a question the other choice still needs, with the path to go back to.
  let path = PATH.loan, at = 0, edit = '', extra = null, mode = 'pay', refused = false, picked = {}, columns = [];
  const now = () => edit || path[at];
  const person = () => ({ age: Number(me.age) || 45, sex: me.sex, tobacco: me.tobacco || 'N', health: me.health || 'good', payment: me.payment, owed: me.owed, years: Number(me.years) || 20, term: Number(me.term) || 20 });
  const lends = () => PRICE.quote(person()).years > 0;   // term is not sold to everyone
  const barred = m => m in OTHERWISE && !lends();
  const whyNot = () => me.health === 'major' ? (mode === 'final' ? 'Term life is hard to get with a major health condition. Final expense coverage usually isn’t.' : 'Paying off a loan is hard to get with a major health condition. Covering the payments usually isn’t.')
    : mode === 'final' ? 'Term life costs a lot more after 65, so this is final expense coverage instead.' : 'Paying off a loan costs a lot more after 65, so this covers the payments instead.';

  function question(dir) {
    const id = now(), a = ASK[id], last = edit || at === path.length - 1;
    $('priceRequest').hidden = true;
    tool.dataset.view = 'ask'; tool.dataset.step = edit || extra ? 'more' : at ? 'on' : 'first';
    $('q').textContent = a.q; $('far').textContent = '';
    $('hint').textContent = id === 'payment' && refused ? whyNot() + ' One more question.' : a.hint || '';
    if (a.pick) $('field').innerHTML = '<div class="choices' + (a.across ? ' across' : '') + '" role="group" aria-labelledby="q">' + a.pick.map(([v, name, more]) =>
      '<button type="button" class="choice" data-v="' + v + '" aria-pressed="' + (me[id] === v) + '"><b>' + name + '</b>' + (more ? '<span>' + more + '</span>' : '') + '</button>').join('') + '</div>';
    else if (a.amount) {
      const { low, high, step } = a.amount;
      $('field').innerHTML = '<div class="dial"><button type="button" data-by="-' + step + '" aria-label="Less">−</button><input id="num" inputmode="numeric" enterkeyhint="next" maxlength="10" aria-labelledby="q" aria-describedby="hint far" value="' + money(me[id]) + '"><button type="button" data-by="' + step + '" aria-label="More">+</button></div>' +
        '<input type="range" id="slide" min="' + low + '" max="' + high + '" step="' + step + '" value="' + me[id] + '" aria-labelledby="q"><div class="ends" aria-hidden="true"><span>' + money(low) + '</span><span>' + money(high) + ' or more</span></div>';
      track();
    } else $('field').innerHTML = '<div class="dial solo"><input id="num" inputmode="numeric" enterkeyhint="next" maxlength="2" aria-labelledby="q" aria-describedby="hint far" placeholder="Your age" value="' + me[id] + '"></div>';
    $('field').className = a.number ? 'snug' : '';   // keeps Next above a phone's keypad
    $('next').hidden = !!a.pick; $('next').textContent = last ? 'See my price' : 'Next'; $('next').disabled = !!a.number && !me[id];
    $('back').hidden = !at && !edit && !extra; $('back').textContent = edit || (extra && !at) ? 'Never mind' : 'Back';
    $('steps').hidden = !!(edit || extra); $('steps').innerHTML = path.map((_, i) => '<i' + (i <= at ? ' class="on"' : '') + '></i>').join('');
    $('count').textContent = edit ? 'Change your answer' : extra && path.length === 1 ? 'One more question' : 'Question ' + (at + 1) + ' of ' + path.length;
    house.light('all'); follow();
    if (!dir) return;
    if (!calm.matches) $('ask').animate([{ opacity: 0, transform: 'translateX(' + 24 * dir + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 230, easing: EASE });
    const n = $('num'), r = $('card').getBoundingClientRect();
    if (n && !touch.matches) n.focus({ preventScroll: true }); else $('q').focus({ preventScroll: true });
    if (r.top < 0 || r.bottom > innerHeight) scrollTo({ top: Math.max(0, scrollY + r.top - Math.max(12, (innerHeight - r.height) / 2)), behavior: calm.matches ? 'auto' : 'smooth' });
  }
  const push = () => { try { history.pushState({}, ''); } catch { /* a framed preview may refuse */ } };
  const begin = v => { path = PATH[v] || PATH.final; if (PATH[v]) mode = v; };
  function answer(id, v) {
    if (v === 'review') return location.assign('policy-review.html');
    const before = me[id];
    me[id] = v; done.add(id); if (id === 'goal' || id === 'other') begin(v);
    if (edit) {
      edit = '';
      // A changed answer can require a different product and an extra question.
      if (barred(mode)) return switchTo(mode, { id, before });
      return show();
    }
    push(); at++;
    if (at < path.length) return question(1);
    const moved = refused && (!!extra || path !== PATH[mode]);
    if (extra) { mode = extra.mode; path = PATH[mode]; at = path.length; extra = null; }
    const bar = barred(mode);   // moved: they just answered the extra question, so the price can still say why
    refused = bar || moved;
    if (bar) { mode = OTHERWISE[mode]; const need = NEEDS[mode].filter(q => !done.has(q)); if (need.length) { path = [...path, ...need]; return question(1); } }
    show(true);
  }
  let pendingChoice;
  function back() {
    clearTimeout(pendingChoice);
    if (edit) { edit = ''; return show(); }
    if (extra && !at) {
      // Never mind cancels the edit as well as the follow-up question.
      if (extra.undo) me[extra.undo.id] = extra.undo.before;
      refused = extra.wasRefused;
      path = extra.path; at = path.length; extra = null; return show();
    }
    if (tool.dataset.view === 'show') at = path.length;
    if (at > 0) { at--; question(-1); }
  }
  addEventListener('popstate', back); $('back').addEventListener('click', back);

  // ---------- answering
  const track = () => { const s = $('slide'); s.style.setProperty('--at', (s.value - s.min) / (s.max - s.min) * 100 + '%'); $('num').style.setProperty('--c', Math.max(8, $('num').value.length)); };
  $('field').addEventListener('click', e => {
    const by = e.target.closest('[data-by]'), c = e.target.closest('.choice'), id = now();
    if (by) {
      const { min, max, step } = ASK[id].amount, n = Math.round((digits($('num').value) + Number(by.dataset.by)) / step) * step, v = Math.min(max, Math.max(min, n));
      $('num').value = money(v); $('slide').value = v; $('next').disabled = false; $('far').textContent = ''; track();
    } else if (c && !c.parentElement.dataset.done) {
      c.parentElement.dataset.done = 1; all('.choice').forEach(x => x.setAttribute('aria-pressed', x === c));
      pendingChoice = setTimeout(() => answer(id, c.dataset.v), calm.matches ? 0 : 170);   // long enough to see which one you tapped
    }
  });
  $('field').addEventListener('input', e => {
    const amount = ASK[now()].amount, box = $('num'); $('far').textContent = '';
    if (e.target.id === 'slide') { box.value = money(e.target.value); track(); }
    else if (amount) { if (digits(box.value)) $('slide').value = digits(box.value); track(); }
    else box.value = box.value.replace(/\D/g, '');
    $('next').disabled = amount ? !digits(box.value) : box.value.length < 2;
  });
  $('field').addEventListener('focusin', e => { if (e.target.id === 'num') e.target.select(); });
  $('field').addEventListener('focusout', e => { if (e.target.id === 'num' && e.target === $('num') && $('slide') && ASK[now()]?.amount && digits(e.target.value)) { e.target.value = money(digits(e.target.value)); track(); } });
  $('ask').addEventListener('submit', e => {
    e.preventDefault(); const id = now(), a = ASK[id], limit = a.amount || a.number; if (!limit) return;
    const n = digits($('num').value); if (!n) return;
    if (n < limit.min || n > limit.max) { $('far').textContent = a.far; $('num').focus(); return; }
    answer(id, n);
  });

  // ---------- the price
  function options(q) {
    if (mode === 'final' || mode === 'family') return q[mode].map(x => ({ ...x, name: money(x.cover) }));
    if (mode === 'loan') return [50, 75, 100].map(share => {
      const x = q.loan.find(o => o.share === share), name = share + '%';
      return x ? { ...x, name, part: { 50: 'half the loan', 75: '75% of the loan', 100: 'the whole loan' }[share] } : { name, off: 'Too small for term' };
    });
    return q.pay.map((x, i) => {
      const name = i ? i + 1 + ' years' : '1 year', months = x.months + ' months';
      if (x.full) return { ...x, name, part: name + ' of payments' };
      return !i || q.pay[i - 1].full ? { ...x, name: months, part: months + ' of payments' } : { name, off: 'Over the limit' };
    });
  }
  const WANT = { pay1: 'covering one year of house payments', pay2: 'covering two years of house payments', pay3: 'covering three years of house payments',
    paymost: 'covering as many house payments as I can get', loan50: 'covering half of my mortgage', loan75: 'covering three quarters of my mortgage', loan100: 'covering my whole mortgage',
    final: 'final expense coverage', family: 'term life for my family' };
  const CHIP = {
    payment: () => money(me.payment) + ' payment', owed: () => money(me.owed) + ' owed', years: () => me.years === '15' ? '15 years or less' : me.years + ' years left', term: () => 'For ' + me.term + ' years', age: () => 'Age ' + me.age,
    sex: () => me.sex === 'F' ? 'Woman' : 'Man', tobacco: () => me.tobacco === 'T' ? 'Tobacco' : 'No tobacco', health: () => ({ good: 'Good health', some: 'Okay health', major: 'Major condition' })[me.health] };
  const PENCIL = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.3 1.7a1.6 1.6 0 0 1 2.3 0l.7.7a1.6 1.6 0 0 1 0 2.3l-8.6 8.6-3.9.9.9-3.9z" fill="currentColor"/></svg>';
  const drafts = all('a[href^="sms:"]').filter(a => !a.closest('#priceRequest,#handoff')).map(a => [a, a.getAttribute('href').split('?')[0], new URL(a.href).searchParams.get('body')]);

  const ref = PARTNER_REF.read(location.search), handoff = HANDOFF.mount({ ref });

  function show(first) {
    tool.dataset.view = 'show';
    if (first) picked = { pay: 1, loan: 1, final: 1, family: 1, ...picked };
    price(first); follow(); $('yours').focus({ preventScroll: true });
    if (tool.getBoundingClientRect().top < -4) toTop();
  }
  function price(first) {
    if (new Date().toISOString().slice(0, 10) >= PRICE.RATES.until) { $('pays').textContent = 'These prices are due for a refresh. Text or call our team for today’s price.'; tool.classList.add('stale'); return; }
    if (barred(mode)) { mode = OTHERWISE[mode]; refused = true; }
    const p = person(), q = PRICE.quote(p), major = p.health === 'major'; columns = options(q);
    if (columns[picked[mode]].off) picked[mode] = columns.map(c => !c.off).lastIndexOf(true);
    const i = picked[mode], x = columns[i], loan = mode === 'loan', years = mode === 'family' ? q.familyYears : loan ? q.years : 0, home = mode === 'pay' || loan;
    const html = columns.map((c, n) => '<label class="opt"><input type="radio" name="pick" value="' + n + '"' + (c.off ? ' disabled' : '') + '><span><b>' + c.name + '</b><i>' + (c.off || span(c.range)) + '</i></span></label>').join('');
    if (html !== price.html) $('options').innerHTML = price.html = html;
    all('[name=pick]')[i].checked = true; $(mode).checked = true; $('for-home').hidden = !home; $('for-other').hidden = home;
    tool.classList.toggle('long', columns.some(c => !c.off && c.range[1] > 999));
    $('why').textContent = refused && !lends() ? whyNot() : '';
    $('tip').textContent = 'Pick a window. ' + (loan ? 'Light is the part paid off.' : home ? 'Lit ones are years covered.' : 'More light is more coverage.');
    roll($('price'), span(x.range));
    $('gets').textContent = money(x.cover);
    $('after').textContent = ' if you pass away' + (years ? ' in the next ' + years + ' years' : '') + (home ? ', enough for ' + x.part : mode === 'final' ? ', for a funeral and any final bills' : ', to use however they need') + '.';
    $('kind').textContent = [
      years ? 'This is ' + years + '-year term life insurance. The price stays the same and the coverage ends when the term does.' : 'This is whole life insurance' + (home ? '' : ', often called final expense or burial insurance') + '. The price stays the same and it doesn’t expire.',
      mode === 'pay' && columns.some(c => c.off || c.id === 'paymost') && 'Plans like this usually stop at ' + money(PRICE.lifeLimit(p.age, p.health)) + (major ? ' with a major condition.' : ' at age ' + p.age + '.'),
      !years && major && 'Many pay less if you die of an illness in the first two years. Our team can help you compare those limits.',
      years && years < (loan ? p.years : p.term) && years + ' years is the longest term here at age ' + p.age + '.',
      years && x.cover > 450000 && 'Amounts over $450,000 may need a fuller application.'
    ].filter(Boolean).join(' ');
    $('chips').innerHTML = NEEDS[mode].concat('age', 'sex', 'tobacco', 'health').map(id => '<button type="button" class="chip press" data-id="' + id + '" aria-label="Change: ' + CHIP[id]() + '">' + CHIP[id]() + PENCIL + '</button>').join('');
    house.light(mode, x, i, columns, first);
    const want = WANT[x.id] || WANT[mode], typed = mode === 'family' ? want : HANDOFF.KIND[mode] + ' ' + want;
    handoff({ mode, pick: i, months: x.months, range: x.range });
    // Only the displayed selection and age may accompany a request.
    const selection = {
      amount: x.name, age: p.age,
      price_context: { goal: want, range: span(x.range), ...(years ? { years } : {}) }
    };
    const form = $('quoteForm');
    if (!$('quoteDone').hidden && JSON.stringify(form.priceSelection) !== JSON.stringify(selection)) {
      // A prepared request belongs to the previous choice. Keep contact fields
      // and consent choices intact, but require a fresh request before showing a new message.
      $('quoteDone').hidden = true;
      $('quoteMessage').textContent = $('copyStatus').textContent = '';
      $('sendText').removeAttribute('href');
      $('sendEmail').removeAttribute('href');
      form.hidden = false;
    }
    form.priceSelection = selection;
    $('priceRequest').hidden = typeof QUOTE_REQUEST === 'undefined' || typeof TEXT_OPT_IN === 'undefined';
    $('else').innerHTML = (home ? [['final', 'Funeral and final bills'], ['family', 'Money for my family']] : [['pay', 'House payments'], ['loan', 'The mortgage']]).map(([m, name]) => '<button type="button" class="chip press" data-mode="' + m + '">' + name + '</button>').join('');
    for (const [a, line, body] of drafts) a.setAttribute('href', line + '?body=' + encodeURIComponent(body.replace('an exact price?', 'an exact price for ' + typed + '?') + (ref ? ' (Ref: ' + ref + ')' : '')));
    $('want').textContent = 'Get the exact price for ' + typed.replace('my ', 'your ').replace('I can', 'you can');
    clearTimeout(price.t); price.t = setTimeout(() => { $('said').textContent = span(x.range).replace('–', ' to ') + ' a month, estimated. ' + $('pays').textContent; }, 500);
    if (first) document.dispatchEvent(new Event('price-used'));
  }
  function choose(n) { if (!columns[n] || columns[n].off || picked[mode] === n) return; picked[mode] = n; price(); }
  $('options').addEventListener('change', e => choose(Number(e.target.value)));
  function switchTo(m, undo) {
    const wasRefused = refused;
    refused = barred(m);
    if (refused) m = OTHERWISE[m];
    const need = NEEDS[m].filter(id => !done.has(id));
    if (need.length) {
      extra = { mode: m, path, undo, wasRefused };
      path = need; at = 0; push(); return question(1);
    }
    mode = m;
    if (undo) show(); else price();
  }
  all('[name=mode]').forEach(r => r.addEventListener('change', () => switchTo(r.value)));
  $('else').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { switchTo(c.dataset.mode); toTop(); } });
  $('chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { edit = c.dataset.id; push(); question(1); } });

  // ---------- digits turn over only where they changed
  function roll(el, text) {
    const before = el.dataset.v || ''; if (before === text) return;
    const up = digits(text) >= digits(before) ? 1 : -1, off = text.length - before.length;
    el.dataset.v = text; el.style.setProperty('--n', text.length); el.replaceChildren();
    [...text].forEach((ch, i) => {
      const s = document.createElement('span'); s.textContent = ch; el.append(s);
      if (calm.matches || before[i - off] === ch || !/\d/.test(ch)) return;
      s.animate([{ transform: 'translateY(' + .32 * up + 'em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE, delay: Math.min(i, 6) * 14, fill: 'backwards' });
    });
  }

  // ---------- the house
  const stage = $('windows'), front = House($('wall'), $('lights'), stage);
  // Payments: whole windows, a pane a month. Everything else: each window is one choice, filled to its share.
  const house = { light(kind, x, i, cols, first) {
    front.show(kind === 'all' ? () => 1 : kind === 'pay' ? (p, n) => n < x.months ? 1 : 0 : p => cols[p.win].off || p.row >= p.win + 2 ? 0 : p.win === i ? 1 : .4,
      kind === 'all' ? 'Three lit windows on the front of a house.' : kind === 'pay' ? x.months + ' of 36 window panes are lit, one for each month of payments covered.' : kind === 'loan' ? 'The chosen window is ' + x.share + '% lit, the share of the loan that gets paid off.' : 'The ' + x.name + ' window is lit.', first);
  } };
  const near = n => all('.opt').forEach((o, i) => o.classList.toggle('near', i === n));
  stage.addEventListener('click', e => { if (tool.dataset.view === 'show') choose(front.column(e)); });
  stage.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') near(front.column(e)); }); stage.addEventListener('pointerleave', () => near(-1));

  // Older browsers can scroll a clipped box while bringing a field into view. Put the house back.
  tool.addEventListener('scroll', () => tool.scrollTo(0, 0));

  // ---------- the next step stays in reach
  const bar = $('bar'), seen = { card: true, go: false, exact: false };
  function follow() {
    const priced = tool.dataset.view === 'show', typing = touch.matches && ['num', 'smsDraft'].includes(document.activeElement?.id), up = !typing && !seen.exact && !(priced ? seen.go : seen.card);
    bar.classList.toggle('up', up); bar.inert = !up; $('again').textContent = priced ? 'Back to my price' : 'Check my price';
  }
  const watch = (id, opt) => new IntersectionObserver(([e]) => { seen[id] = e.isIntersecting; follow(); }, opt).observe($(id));
  watch('card'); watch('go', { threshold: .6 }); watch('exact', { rootMargin: '0px 0px -30% 0px' });
  // Out of the way while a phone's keyboard is open.
  for (const type of ['focusin', 'focusout']) tool.addEventListener(type, () => setTimeout(follow));
  $('again').addEventListener('click', () => { toTop(); $(tool.dataset.view === 'show' ? 'yours' : 'q').focus({ preventScroll: true }); });

  const sample = PRICE.quote({ age: 45, sex: '', tobacco: 'N', health: 'good', payment: 1600, owed: 200000, years: 20 }).loan[0];
  $('eg').textContent = 'A healthy 45-year-old who doesn’t smoke can cover half of a $200,000 mortgage for 20 years for about ' + span(sample.range).replace('–', '\u2060–\u2060') + ' a month.';
  // Other pages link straight to a choice, such as price/#final, so the first question is already answered.
  // The estimator also passes the balance, as price/#loan&owe=200000. The part after # never leaves the browser, and it is cleared once read.
  const [start, owe] = location.hash.slice(1).split('&owe='), from = start.split('&')[0], shared = HANDOFF.open(location.hash);
  if (from === 'loan' && /^[1-9]\d{3,6}$/.test(owe)) { me.owed = Number(owe); try { history.replaceState(null, '', location.pathname + location.search + '#loan'); } catch { /* a framed preview may refuse */ } }
  if (PATH[from]) { me.goal = from in NEEDS && (from === 'final' || from === 'family') ? 'other' : from; me.other = me.goal === 'other' ? from : ''; done.add('goal').add('other'); begin(from); at = me.goal === 'other' ? 2 : 1; }
  else if (from === 'other') { me.goal = 'other'; done.add('goal'); begin('other'); at = 1; }
  // A link from "Share with my spouse" also carries the size, the price they saw and maybe the state.
  if (shared) {
    picked[shared.mode] = shared.pick; if (shared.state) $('qrState').value = shared.state;
    const what = HANDOFF.label(shared);
    $('shared').textContent = 'Shared with you: ' + what + (shared.range ? ', estimated at ' + span(shared.range) + ' a month for the person who sent it' : '') + '. Answer these to see your own price.';
    $('shared').hidden = false;
  }
  question(0);
})();
