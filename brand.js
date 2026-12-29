// Family brand behaviors (ported from the approved V3 concept): menu, photo slideshow, video player, the planner and
// calculators, the policy checkup, call preparation, FAQ search and printable worksheets. Every page reads and works
// without this file. Prices come only from price/quote.js, the same model as /price/, so a visitor never sees two
// numbers for the same inputs. Nothing typed here leaves the page: there is no form, no storage beyond a 60-second
// hand-off between two pages, and analytics get a fixed event name only, never an amount.
(() => {
  'use strict';
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const pressed = (el, on) => el.setAttribute('aria-pressed', String(on));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // A planner selection replaces the link after ref.js has tagged the initial markup.
  const compareLink = slug => {
    const url = new URL('/' + slug + '/#compare', location.href);
    const ref = typeof PARTNER_REF === 'object' && PARTNER_REF.read(location.search);
    return ref ? PARTNER_REF.add(url.href, location.href, ref) : url.href;
  };
  const PHONE = '+14704703871';
  const priced = () => typeof PRICE === 'object' && new Date() < new Date(PRICE.RATES.until + 'T00:00:00Z');

  // A fixed event name for Clarity, only when the visitor already allowed it (agency-privacy.js creates window.clarity).
  const sent = new Set();
  const track = tag => {
    if (sent.has(tag) || !/^[a-z][-a-z0-9]{0,48}$/.test(tag) || typeof window.clarity !== 'function') return;
    sent.add(tag); window.clarity('event', 'calc_' + tag);
  };

  // Text us my numbers: the topic and the amounts on screen, never a name, phone number, age or health detail.
  const textLink = (key, words) => $$(`[data-sms="${key}"]`).forEach(a => {
    a.href = 'sms:' + PHONE + '?body=' + encodeURIComponent('Hi Beiling Agency, ' + words + ' Could we talk it through?');
  });

  // Numbers roll from the last value to the new one. Screen readers hear only the final text (aria-busy while rolling).
  const rolls = new WeakMap();
  function roll(el, text) {
    if (!el) return;
    const nums = s => (s.match(/\d[\d,]*/g) || []).map(n => Number(n.replace(/,/g, '')));
    const from = rolls.get(el) ?? nums(el.textContent), to = nums(text);
    rolls.set(el, to);
    cancelAnimationFrame(el.rollFrame);
    if (calm.matches || from.length !== to.length || !to.length || from.every((n, i) => n === to[i])) { el.textContent = text; return; }
    const live = el.closest('[aria-live]'); live?.setAttribute('aria-busy', 'true');
    const start = performance.now(), parts = text.split(/\d[\d,]*/);
    const step = now => {
      const t = Math.min(1, (now - start) / 520), e = 1 - Math.pow(1 - t, 3);
      el.textContent = parts.map((p, i) => i < to.length ? p + Math.round(from[i] + (to[i] - from[i]) * e).toLocaleString('en-US') : p).join('');
      if (t < 1) el.rollFrame = requestAnimationFrame(step); else { el.textContent = text; live?.setAttribute('aria-busy', 'false'); }
    };
    el.rollFrame = requestAnimationFrame(step);
  }

  // ---- Menu ----
  const nav = $('#primary'), menu = $('.f-menu'), trigger = $('.f-nav-trigger'), dropdown = $('#options'), head = $('.f-head');
  if (nav && menu && trigger && dropdown) {
    const setOptions = open => { trigger.setAttribute('aria-expanded', String(open)); dropdown.hidden = !open; };
    const setNav = open => {
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('f-open', open);
      if (!open) setOptions(false);
      else trigger.focus({ preventScroll: true });
    };
    menu.addEventListener('click', () => setNav(!nav.classList.contains('f-open')));
    trigger.addEventListener('click', () => setOptions(dropdown.hidden));
    document.addEventListener('click', e => {
      if (!e.target.closest('.f-dropdown')) setOptions(false);
      if (!e.target.closest('.f-head') || e.target.closest('a')) setNav(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if (!dropdown.hidden) { setOptions(false); trigger.focus(); } else if (nav.classList.contains('f-open')) { setNav(false); menu.focus(); }
    });
    head.addEventListener('focusout', e => { if (e.relatedTarget && !head.contains(e.relatedTarget)) setNav(false); });
    matchMedia('(min-width:961px)').addEventListener?.('change', () => setNav(false));
  }

  // ---- Video: starts only when asked, with captions and a close button. ----
  const film = $('#film'), video = film?.querySelector('video');
  if (film && video && typeof film.showModal === 'function') {
    const stop = () => { video.pause(); if (film.open) film.close(); };
    $$('[data-film]').forEach(b => b.addEventListener('click', () => {
      film.showModal();
      if (video.ended) video.currentTime = 0;
      video.play().catch(e => { if (e.name === 'NotSupportedError') film.querySelector('.f-film-error').hidden = false; });
    }));
    film.querySelector('source')?.addEventListener('error', () => { film.querySelector('.f-film-error').hidden = false; });
    film.querySelector('.f-close-film').addEventListener('click', stop);
    film.querySelector('.f-film-link')?.addEventListener('click', stop);
    film.addEventListener('close', () => video.pause());
    film.addEventListener('click', e => { if (e.target === film) stop(); });
    addEventListener('pagehide', stop);
  }

  // ---- Home: the photographs crossfade every 14 seconds; the headline and buttons never move. ----
  const play = $('.f-autoplay');
  if (play) {
    const photos = $$('.f-still'), frames = $$('.f-frame');
    let active = 0, paused = calm.matches, clock;
    const show = i => { active = i; photos.forEach((p, j) => p.classList.toggle('f-current', i === j)); frames.forEach((b, j) => pressed(b, i === j)); };
    const run = () => {
      clearInterval(clock);
      if (!paused && !document.hidden && !film?.open) clock = setInterval(() => show((active + 1) % photos.length), 14000);
      play.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      play.classList.toggle('f-paused', paused);
      $('.f-stills').classList.toggle('f-paused', paused);
    };
    play.addEventListener('click', () => { paused = !paused; run(); });
    frames.forEach((b, i) => b.addEventListener('click', () => { show(i); paused = true; run(); }));
    document.addEventListener('visibilitychange', run);
    video?.addEventListener('play', run); film?.addEventListener('close', run);
    calm.addEventListener?.('change', e => { paused = e.matches; run(); });
    run();
  }

  // ---- Home planner: a coverage goal, no price. It hands the goal to the next page once, for 60 seconds. ----
  const range = $('#amount');
  if (range) {
    const plans = {
      mortgage: { name: 'mortgage', title: 'Keeping the house', copy: 'If you passed away, how much of the mortgage would you want your family to be able to pay off?', label: 'Mortgage balance to cover', min: 10000, max: 1000000, step: 5000, value: 250000, saved: 0, image: 'home', alt: 'A porch light shining on the steps of a family home.' },
      income: { name: 'family income', title: 'Covering everyday bills', copy: 'Think about what your family would need each month for groceries, utilities, childcare and other living costs if your paycheck stopped.', label: 'Monthly amount to replace', min: 500, max: 15000, step: 100, value: 3500, saved: 0, image: 'family', alt: 'A father carrying his smiling daughter on his shoulders.' },
      final: { name: 'final expenses', title: 'Planning for final expenses', copy: 'Choose what you’d like to set aside for funeral expenses, burial or cremation, and other bills your family may face.', label: 'Expenses to cover', min: 1000, max: 50000, step: 500, value: 15000, saved: 0, image: 'legacy', alt: 'A grandmother sharing a laugh with her granddaughter.' }
    };
    const years = $('#years'), existing = $('#existing'), deep = $('#deep-link'), img = $('#plan-image');
    let goal = 'mortgage', remaining = 0, used = false;
    const paint = input => input.style.setProperty('--fill', (input.value - input.min) / (input.max - input.min) * 100 + '%');
    const update = () => {
      const plan = plans[goal];
      plan.value = Number(range.value);
      plan.saved = Number(existing.value.replace(/\D/g, '')) || 0;
      const months = goal === 'income' ? Number(years.value) * 12 : 1;
      remaining = Math.max(0, plan.value * months - plan.saved);
      $('#goal-val').textContent = money(plan.value);
      range.setAttribute('aria-valuetext', money(plan.value));
      $('#year-val').textContent = years.value + (years.value === '1' ? ' year' : ' years');
      roll($('#result'), money(remaining));
      $('#result').previousElementSibling.textContent = remaining === 0 ? 'Goal already covered' : 'Amount left to cover';
      const [route, label] = { mortgage: ['mortgage-protection', 'Compare mortgage options'], income: ['income-protection', 'Compare income protection'], final: ['final-expenses', 'Compare final expenses'] }[goal];
      deep.href = compareLink(route);
      deep.textContent = label;
      deep.hidden = remaining === 0;
      textLink('plan', remaining
        ? 'I used the planner on your site. My ' + plan.name + ' goal comes to about ' + money(remaining) + ' after what I already have set aside.'
        : 'I used the planner on your site and I think my ' + plan.name + ' goal is already covered. I would like a second look.');
      paint(range); paint(years);
    };
    const select = key => {
      goal = key;
      const plan = plans[key];
      $$('.f-chooser button').forEach(b => pressed(b, b.dataset.plan === key));
      $('#plan-title').textContent = plan.title;
      $('#plan-copy').textContent = plan.copy;
      $('#goal-label').textContent = plan.label;
      img.src = img.getAttribute('src').replace(/\w+\.webp$/, plan.image + '.webp');
      img.alt = plan.alt;
      img.style.objectPosition = key === 'income' ? '84% 30%' : key === 'final' ? '87% 34%' : '76% 52%';
      range.min = plan.min; range.max = plan.max; range.step = plan.step; range.value = plan.value;
      existing.value = plan.saved.toLocaleString('en-US');
      $('#income-years').hidden = key !== 'income';
      $('#min-amt').textContent = money(plan.min); $('#max-amt').textContent = money(plan.max);
      update();
    };
    const touched = () => { if (!used) { used = true; track('planner'); } };
    $$('[data-plan]').forEach(b => b.addEventListener('click', () => { select(b.dataset.plan); touched(); }));
    existing.addEventListener('focus', () => { existing.value = String(plans[goal].saved); existing.select(); });
    existing.addEventListener('input', () => { existing.value = existing.value.replace(/\D/g, '').slice(0, 9); update(); touched(); });
    existing.addEventListener('blur', () => { existing.value = plans[goal].saved.toLocaleString('en-US'); });
    range.addEventListener('input', () => { update(); touched(); });
    years.addEventListener('input', () => { update(); touched(); });
    const initial = new URLSearchParams(location.search).get('goal');
    select(['income', 'final'].includes(initial) ? initial : 'mortgage');
    deep.addEventListener('click', () => {
      // Carry the goal across this one navigation only, never in the URL.
      try {
        if (goal === 'mortgage') sessionStorage.setItem('loanGoal', JSON.stringify([remaining, Date.now()]));
        else sessionStorage.setItem('plan-' + goal, JSON.stringify({ remaining, value: plans[goal].value, saved: plans[goal].saved, years: +years.value, at: Date.now() }));
      } catch {}
    });
  }

  // Shared helpers for the three calculators.
  const age = $('#sample-age');
  const say = (ok, text) => { roll($('#premium'), ok); $('#type').textContent = text; };

  // ---- Mortgage: a few years of payments (whole life) or a share of the loan (20-year term). ----
  const modes = $$('[data-mode]');
  if (modes.length && $('#house-amount')) {
    const parts = $$('.f-parts button'), entry = $('#house-amount'), fmt = n => n.toLocaleString('en-US');
    const settings = {
      pay: { value: 1600, index: 1, label: 'Monthly mortgage payment', question: 'How many years of payments?', labels: ['1 year', '2 years', '3 years'] },
      loan: { value: 200000, index: 0, label: 'Mortgage balance', question: 'What share of the balance?', labels: ['50%', '75%', '100%'] }
    };
    let mode = 'pay', used = false;
    try {
      const prev = JSON.parse(sessionStorage.getItem('loanGoal'));
      sessionStorage.removeItem('loanGoal');
      if (prev && location.hash === '#compare' && Date.now() - prev[1] < 60000 && prev[0] > 0 && prev[0] <= 1000000) { mode = 'loan'; settings.loan.value = prev[0]; settings.loan.index = 2; }
    } catch {}
    const update = () => {
      const pay = mode === 'pay', { value, index } = settings[mode], months = [12, 24, 36][index], share = [50, 75, 100][index];
      const goal = pay ? months * value : Math.round(value * share / 100);
      // The same inputs /price/ uses: good health, no tobacco, either sex, 20-year term for the loan.
      const p = { age: +age.value, health: 'good', tobacco: 'N', sex: '', years: 20, payment: settings.pay.value, owed: settings.loan.value };
      const prices = typeof PRICE === 'object' ? PRICE.quote(p) : null;
      const example = !prices ? null : pay ? prices.pay[index] : prices.loan.find(x => x.share === share);
      const ok = priced() && goal >= (pay ? 5000 : 25000) && goal <= (pay ? PRICE.lifeLimit(p.age, p.health) : 1000000) && example && (pay ? example.full : true);
      parts.forEach((b, i) => pressed(b, i === index));
      roll($('#house-goal'), goal ? money(goal) : '—');
      $('#math').textContent = !goal ? 'Enter an amount to see your coverage goal.' : pay ? money(value) + ' a month for ' + months + ' months.' : share + '% of a ' + money(value) + ' balance.';
      $('#cost-label').textContent = ok ? 'Estimated monthly cost' : 'Monthly cost';
      const range = ok ? example.range.map(money).join('–') : 'Price on a call';
      say(range, !goal ? 'Choose a payment or loan balance to begin.' : !ok ? 'This example falls outside the price ranges shown here. Matt can check options with you.'
        : (pay ? 'Whole life' : '20-year term life') + ' example for ' + money(example.cover) + ' at age ' + age.value + ', good health, no tobacco.');
      textLink('mortgage', !goal ? 'I am looking at mortgage protection on your site.'
        : 'I compared mortgage protection on your site: ' + (pay ? 'covering ' + months / 12 + (months === 12 ? ' year' : ' years') + ' of ' + money(value) + ' house payments (' + money(goal) + ')' : 'paying off ' + share + '% of a ' + money(value) + ' balance (' + money(goal) + ')') + (ok ? ', estimated at ' + range + ' a month.' : '.'));
    };
    const render = () => {
      const s = settings[mode];
      modes.forEach(b => pressed(b, b.dataset.mode === mode));
      $('#house-label').textContent = s.label; $('#period').textContent = s.question;
      parts.forEach((b, i) => b.textContent = s.labels[i]);
      entry.value = s.value ? fmt(s.value) : '';
      update();
    };
    const touched = () => { if (!used) { used = true; track('mortgage'); } };
    modes.forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; render(); touched(); }));
    parts.forEach((b, i) => b.addEventListener('click', () => { settings[mode].index = i; update(); touched(); }));
    entry.addEventListener('focus', () => { entry.value = settings[mode].value || ''; entry.select(); });
    entry.addEventListener('input', () => { entry.value = entry.value.replace(/\D/g, '').slice(0, mode === 'pay' ? 5 : 8); settings[mode].value = Number(entry.value) || 0; update(); touched(); });
    entry.addEventListener('blur', () => { entry.value = settings[mode].value ? fmt(settings[mode].value) : ''; });
    age.addEventListener('change', () => { update(); touched(); });
    render();
  }

  // ---- Family income (20-year term) and final expenses (whole life) ----
  const calc = $('[data-quote]');
  if (calc) {
    const income = calc.dataset.quote === 'income', field = $('#need'), carried = $('#carried');
    const choices = $$('[data-amount]'), bills = $$('[data-bill]'), digits = () => Number(field.value.replace(/\D/g, '')) || 0;
    let amount = +choices[1].dataset.amount, need = digits(), saved = 0, used = false;
    try {
      const key = 'plan-' + calc.dataset.quote, prev = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (prev && location.hash === '#compare' && Date.now() - prev.at < 60000 && Number.isInteger(prev.remaining) && prev.remaining > 0 && prev.remaining <= 3600000 && prev.value > 0 && prev.saved >= 0) {
        need = prev.value; amount = prev.remaining; saved = prev.saved;
        field.value = need.toLocaleString('en-US');
        if (!choices.some(b => +b.dataset.amount === amount)) { carried.hidden = false; carried.textContent = 'My goal · ' + money(amount); carried.dataset.amount = amount; choices.push(carried); }
        const note = $('.f-carried-note');
        note.hidden = false;
        note.textContent = 'Your plan' + (income ? ' for ' + prev.years + (prev.years === 1 ? ' year' : ' years') : '') + ' includes ' + money(saved) + ' already set aside. ' + (saved ? 'That amount counts toward your total.' : '');
      }
    } catch {}
    const recalc = () => {
      const total = amount + saved, diff = total - need, months = need ? Math.floor(total / need) : 0;
      const p = { age: +age.value, sex: '', health: 'good', tobacco: 'N' };
      const ok = priced() && amount >= (income ? 25000 : 5000) && amount <= (income ? 1000000 : PRICE.lifeLimit(p.age, p.health));
      const range = ok ? (income ? PRICE.termRange(p, amount, 20) : PRICE.lifeRange(p, amount)) : null;
      const cover = money(amount) + (saved ? ' plus ' + money(saved) + ' set aside' : '');
      choices.forEach(b => pressed(b, +b.dataset.amount === amount));
      bills.forEach(b => pressed(b, +b.dataset.bill === need));
      $('#outcome').textContent = income ? 'Months of support' : diff < 0 ? 'Still needed' : 'Left after costs';
      roll($('#out-val'), !need ? '—' : income ? (months < 1 ? '< 1' : months.toLocaleString('en-US')) + (months <= 1 ? ' month' : ' months') : money(Math.abs(diff)));
      $('#math').textContent = !need ? 'Enter an amount to compare benefits.' : income ? cover + ' at ' + money(need) + ' per month.' : cover + ' against ' + money(need) + ' in costs.';
      const price = ok ? range.map(money).join('–') : 'Price on a call';
      say(price, ok ? (income ? '20-year term life' : 'Whole life') + ' example for ' + money(amount) + ' at age ' + p.age + ', good health, no tobacco.' : 'A price for this amount isn’t shown here. Matt can check options with you.');
      textLink(income ? 'income' : 'final', income
        ? 'I used the family income calculator on your site: a ' + money(amount) + ' benefit at ' + money(need) + ' a month' + (need ? ' lasts about ' + months + ' months' : '') + (ok ? ', estimated at ' + price + ' a month.' : '.')
        : 'I used the final expense calculator on your site: ' + money(amount) + ' of coverage against ' + money(need) + ' in costs' + (ok ? ', estimated at ' + price + ' a month.' : '.'));
    };
    const touched = () => { if (!used) { used = true; track(income ? 'income' : 'final'); } };
    field.addEventListener('focus', () => { field.value = need || ''; field.select(); });
    field.addEventListener('input', () => { field.value = field.value.replace(/\D/g, '').slice(0, 7); need = digits(); recalc(); touched(); });
    field.addEventListener('blur', () => { field.value = need ? need.toLocaleString('en-US') : ''; });
    age.addEventListener('change', () => { recalc(); touched(); });
    choices.forEach(b => b.addEventListener('click', () => { amount = +b.dataset.amount; recalc(); touched(); }));
    bills.forEach(b => b.addEventListener('click', () => { need = +b.dataset.bill; field.value = need.toLocaleString('en-US'); recalc(); touched(); }));
    recalc();
  }

  // ---- Policy checkup: each answer lights a window and removes a question. ----
  if ($('#review-sheet')) {
    const boxes = $$('[data-ask]'), panes = $$('.f-pane');
    let used = false;
    const refresh = () => {
      const missing = boxes.filter(b => !b.checked);
      roll($('#count'), (boxes.length - missing.length) + ' of ' + boxes.length + ' checked');
      $('#ask').replaceChildren(...missing.map(b => { const li = document.createElement('li'); li.textContent = b.dataset.ask; return li; }));
      $('#list-title').textContent = missing.length ? 'Questions for my review' : 'All five checked';
      $('#complete').hidden = missing.length !== 0;
      $('#ask').hidden = !missing.length;
      panes.forEach((pane, i) => pane.classList.toggle('f-lit', boxes[i].checked));
      textLink('review', missing.length ? 'I did the policy checkup on your site and have ' + (missing.length === 1 ? 'one question' : missing.length + ' questions') + ' about my policy.'
        : 'I did the policy checkup on your site and would like a second look at my policy.');
    };
    boxes.forEach(b => b.addEventListener('change', () => { refresh(); if (!used) { used = true; track('review'); } }));
    $('#reset').addEventListener('click', () => { boxes.forEach(b => b.checked = false); refresh(); });
    refresh();
  }

  // ---- Printable worksheets ----
  $$('[data-print]').forEach(b => { b.hidden = false; b.addEventListener('click', () => {
    document.documentElement.classList.add('f-printing');
    document.getElementById(b.dataset.print).classList.add('f-target');
    print();
  }); });
  addEventListener('afterprint', () => { document.documentElement.classList.remove('f-printing'); $$('.f-target').forEach(el => el.classList.remove('f-target')); });

  // ---- How it works: the topic changes what to bring and which calculator to try. ----
  if ($('#prepare')) {
    const calls = [
      ['Mortgage protection', 'mortgage-protection', 'Compare mortgage options', ['Your monthly mortgage payment', 'Your loan balance and years left', 'Any life insurance already set aside for the house']],
      ['Family income', 'income-protection', 'Estimate income replacement', ['What your family spends each month', 'Income that would continue and extra care costs', 'How long your family would need support']],
      ['Final expenses', 'final-expenses', 'Compare funeral costs', ['Burial or cremation preferences', 'A local estimate or prepaid arrangements', 'What you’d feel comfortable paying each month']],
      ['Existing policy review', 'policy-review', 'Check my policy', ['Your latest policy summary or statement', 'Current payment and benefit amount', 'Any recent changes at home or work']]
    ];
    const tabs = $$('.f-prep-tabs button');
    const choose = i => {
      const [topic, slug, title, items] = calls[i], a = $('#call-list .f-story-link');
      $('#call-list h3').textContent = topic;
      $('#call-list ul').replaceChildren(...items.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
      a.href = compareLink(slug); a.textContent = title;
      tabs.forEach((b, j) => pressed(b, j === i));
      textLink('prep', 'I would like to book a call about ' + topic.toLowerCase() + '.');
    };
    tabs.forEach((b, i) => b.addEventListener('click', () => choose(i)));
    choose(0);
  }

  // ---- FAQ search ----
  const lookup = $('#lookup');
  if (lookup) {
    const tabs = $$('.f-topics button'), groups = $$('.f-topic');
    let topic = 0;
    const clean = t => t.toLowerCase().replace(/[’']/g, '').trim();
    const filter = () => {
      let count = 0;
      const terms = clean(lookup.value).split(/\s+/).map(t => t.replace(/ies$/, 'y').replace(/s$/, ''));
      tabs.forEach((b, i) => pressed(b, i === topic));
      groups.forEach((g, i) => {
        let visible = 0;
        g.querySelectorAll('details').forEach(d => {
          const hay = clean(g.querySelector('h2').textContent + ' ' + d.querySelector('summary').textContent + ' ' + d.querySelector('p').textContent);
          d.hidden = (topic > 0 && i + 1 !== topic) || !terms.every(w => hay.includes(w));
          if (!d.hidden) { count++; visible++; } else d.open = false;
        });
        g.hidden = visible === 0;
      });
      $('#none').hidden = count !== 0;
      $('.f-match-count').textContent = count + (count === 1 ? ' question' : ' questions');
    };
    lookup.addEventListener('input', filter);
    tabs.forEach((b, i) => b.addEventListener('click', () => { topic = i; filter(); }));
    $('#clear-filter').addEventListener('click', () => { lookup.value = ''; topic = 0; filter(); lookup.focus(); });
    filter();
  }

  // ---- Home tools row: a small gauge follows the swipe on phones. ----
  const row = $('.f-tools-row'), gauge = $('.f-gauge');
  if (row && gauge) {
    const cards = [...row.children], n = gauge.querySelector('b'), bar = gauge.querySelector('.f-rail i');
    let frame = 0;
    const draw = () => {
      frame = 0;
      const max = row.scrollWidth - row.clientWidth, p = max > 0 ? row.scrollLeft / max : 0;
      const i = Math.round(p * (cards.length - 1));
      n.textContent = i + 1;
      bar.style.transform = 'scaleX(' + ((i + 1) / cards.length).toFixed(4) + ')';
    };
    row.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(draw); }, { passive: true });
    draw();
  }
})();
