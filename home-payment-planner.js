// Adds up house payments and lights one pane for each month. Nothing is saved or sent.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)], payment = $('payment'), months = $('months');
  const house = House($('wall'), $('lights'), $('windows')), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const whole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }), exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const money = cents => (cents % 100 ? exact : whole).format(cents / 100);
  // Dollars become exact cents once. A value that doesn't parse shows a message, never an old total.
  function cents(text) {
    const m = text.trim().match(/^\$?\s*(\d{1,6}|\d{1,3},\d{3})(?:\.(\d{1,2}))?$/); if (!m) return null;
    const n = Number(m[1].replace(',', '')) * 100 + Number((m[2] || '').padEnd(2, '0')); return n > 0 ? n : null;
  }
  const time = n => n === 1 ? 'That is one month nobody has to scramble for.' : n < 6 ? 'That gives your family a little time to catch their breath.' : n < 9 ? 'That gives your family half a year before any big decision.' : n < 12 ? 'That could carry your family through a school year.' : n < 18 ? 'That gives your family a year to decide whether to stay or move.' : n < 24 ? 'That gives a spouse time to find work, or to sell without a rush.' : n < 36 ? 'That gives your family two years to get back on their feet.' : 'That is three years of payments your family won’t have to find.';
  const say = n => n + ' of 36 window panes are lit, one for each month.', light = (n, words) => house.show((p, i) => i < n ? 1 : 0, words);
  // The total climbs one payment at a time while the panes come on, so the two read as one thing. A fifth of a second at most.
  let shown = { n: 12, each: 160000 }, raf = 0, heard = 0;
  function run(n, each) {
    cancelAnimationFrame(raf);
    const from = shown, gap = Math.abs(n - from.n), ms = calm.matches || (!gap && each === from.each) ? 0 : Math.min(190, 100 + gap * 9), start = performance.now(); let lit = -1;
    const step = t => {
      const k = ms ? Math.min(1, Math.max(0, (t - start) / ms)) : 1, now = k === 1 ? { n, each } : { n: Math.round(from.n + (n - from.n) * k), each: gap ? each : Math.round((from.each + (each - from.each) * (1 - (1 - k) ** 3)) / 100) * 100 };
      shown = now; if (now.n !== lit) light(lit = now.n, say(n));
      $('total').textContent = money(now.n * now.each); if (k < 1) raf = requestAnimationFrame(step);
    };
    if (ms) raf = requestAnimationFrame(step); else step(start);
  }
  function update() {
    const each = cents(payment.value), n = Number(months.value), period = n === 1 ? '1 month' : n + ' months';
    payment.setAttribute('aria-invalid', each === null); payment.style.setProperty('--c', Math.max(8, payment.value.length)); months.setAttribute('aria-valuetext', period);
    $('error').textContent = each === null ? 'Type an amount like 1,600 or 1,642.50.' : ''; $('period').textContent = period; $('say').textContent = time(n);
    $('equation').textContent = each === null ? 'Check the payment below' : n === 1 ? '1 payment of ' + money(each) : n + ' payments of ' + money(each);
    if (each === null) { cancelAnimationFrame(raf); $('total').textContent = '—'; light(n, say(n)); shown = { n, each: shown.each }; } else run(n, each);
    for (const b of all('[data-months]')) { b.setAttribute('aria-pressed', Number(b.dataset.months) === n); b.lastChild.textContent = each === null ? '—' : money(each * b.dataset.months); }
    clearTimeout(heard); heard = setTimeout(() => { $('c-heard').textContent = each === null ? '' : money(each * n) + ' covers ' + period + '. ' + time(n); }, 500);
  }
  const set = n => { months.value = n; months.dispatchEvent(new Event('input')); };
  const preset = () => { const m = /^#months-(\d{1,2})$/.exec(location.hash); if (m && m[1] >= 1 && m[1] <= 36) set(m[1]); };
  payment.addEventListener('input', update); months.addEventListener('input', update);
  payment.addEventListener('focus', () => payment.select()); payment.addEventListener('blur', () => { const c = cents(payment.value); if (c !== null) { payment.value = money(c); update(); } });
  for (const b of all('[data-by]')) b.addEventListener('click', () => { const c = cents(payment.value) ?? 160000; payment.value = money(Math.min(99999900, Math.max(5000, c + Number(b.dataset.by) * 100))); update(); });
  for (const b of all('[data-step]')) b.addEventListener('click', () => set(Number(months.value) + Number(b.dataset.step)));
  for (const b of all('[data-months]')) b.addEventListener('click', () => set(b.dataset.months));
  addEventListener('hashchange', preset); addEventListener('pageshow', update); update(); preset();
})();
