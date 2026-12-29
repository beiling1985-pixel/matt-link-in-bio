// Small shared behaviors. Everything still works without this file.
(() => {
  'use strict';
  const $ = q => document.querySelector(q), all = q => [...document.querySelectorAll(q)];

  // Phones keep the next step in reach once the first button scrolls away, and it steps aside at Matt's section and while someone types.
  // The home page keeps its own bar. Other pages get Call, Text and My price, except the consent and legal pages, which have none.
  const home = /^\/(?:index\.html)?$/.test(location.pathname), legal = /^\/(?:text-us|privacy|sms-terms|terms|404)(?:\/|\.html|$)/.test(location.pathname);
  let bar = $('.bar'), first = $('.hero .go, .hero .card, .tool, .f-hero .f-btn');
  const matt = $('#exact');
  if (!home && !legal) {
    if (!bar) { bar = document.createElement('div'); bar.inert = true; $('footer')?.before(bar); }
    const link = (kind, href, words) => { const a = document.createElement('a'); a.className = 'press'; a.dataset.ba = kind; a.dataset.cta = 'bar-' + kind; a.href = href; a.textContent = words; return a; };
    // A family page can name its own third button: a price path (data-bar-price="price/#final") or a booked review ("book").
    const own = document.body.dataset, booking = $('a[href^="https://calendar.google.com/calendar/appointments/"]');
    const third = own.barPrice === 'book' && booking ? link('book', booking.href, own.barLabel || 'Book a call')
      : link('price', new URL(/^price\/[\w#-]*$/.test(own.barPrice || '') ? own.barPrice : 'price/', document.currentScript.src).href, own.barLabel || 'My price');
    // Quote pages put hidden receipt and draft links before the general contact link.
    const text = $('#quoteForm') ? $('a[data-cta="text"][href^="sms:"]') : $('a[href^="sms:"]');
    bar.className = 'bar bar3'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Reach our team');
    bar.replaceChildren(link('call', 'tel:+14704703871', 'Call'),
      link('text', text?.getAttribute('href') || 'sms:+14704703871?body=' + encodeURIComponent('Hi Beiling Agency, I have a question about life insurance.'), 'Text'),
      third);
    first = document.createElement('div'); first.className = 'screen1'; document.body.append(first);   // as tall as the first screen, and invisible
  }
  if (bar && first && 'IntersectionObserver' in window) {
    const seen = { first: true, matt: false, typing: false };
    const follow = () => { const up = !seen.first && !seen.matt && !seen.typing; bar.classList.toggle('up', up); bar.inert = !up; };
    const watch = (el, key, opt) => el && new IntersectionObserver(([e]) => { seen[key] = e.isIntersecting; follow(); }, opt).observe(el);
    watch(first, 'first'); watch(matt, 'matt', { rootMargin: '0px 0px -30% 0px' });
    if (!home) for (const [type, on] of [['focusin', true], ['focusout', false]]) document.addEventListener(type, e => { if (e.target.matches?.('input:not([type=radio],[type=checkbox],[type=range]),select,textarea')) { seen.typing = on; follow(); } });
  }
  const menu = $('#menu'); menu?.addEventListener('click', e => { if (e.target.closest('a')) menu.hidePopover?.(); });

  // Checklists count what is ticked. Nothing is saved or sent.
  for (const list of all('.check')) {
    const boxes = [...list.querySelectorAll('input')], say = list.querySelector('[role=status]');
    const count = () => { say.textContent = boxes.filter(b => b.checked).length + ' of ' + boxes.length + ' done'; };
    list.addEventListener('change', count); addEventListener('pageshow', count); count();
  }
  for (const b of all('.print')) { b.hidden = false; b.addEventListener('click', () => print()); }

  // One answer at a time, with links that can open a given one.
  const picker = $('.route-picker');
  if (picker) {
    const buttons = [...picker.querySelectorAll('[data-choice]')];
    const choose = id => buttons.forEach(b => { b.setAttribute('aria-pressed', b.dataset.choice === id); document.getElementById(b.dataset.choice).hidden = b.dataset.choice !== id; });
    const fromLink = () => { const b = buttons.find(x => '#' + x.dataset.choice === location.hash); if (b) choose(b.dataset.choice); };
    choose(buttons[0].dataset.choice); fromLink(); addEventListener('hashchange', fromLink); picker.hidden = false;
    picker.addEventListener('click', e => { const b = e.target.closest('[data-choice]'); if (b) choose(b.dataset.choice); });
  }
  // Sliders fill up to where they are set.
  const fill = s => s.style.setProperty('--at', (s.value - s.min) / (s.max - s.min) * 100 + '%');
  for (const s of all('input[type=range]')) { fill(s); s.addEventListener('input', () => fill(s)); addEventListener('pageshow', () => fill(s)); }
})();


// Pictures that answer a tap. Every answer is also in plain words lower on the same page.
addEventListener('DOMContentLoaded', () => {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];
  const press = (key, group) => all('button', group).forEach(k => k.setAttribute('aria-pressed', k === key));
  const money = n => '$' + n.toLocaleString('en-US');

  // Mortgage protection: a year of payments lights one window, a share of the loan lights the house that far up.
  const mp = $('.a-mp');
  if (mp && typeof House === 'function') {
    const keys = $('.a-keys', mp), got = $('.a-got', mp), go = $('.go', mp), still = $('.lit', mp), lights = $('#lights'), house = House($('#wall'), lights, $('#windows'));
    // The still picture stays up until someone taps, so the windows never start dark, even if the live one can't load.
    const live = () => { if (lights.classList.contains('on')) still.remove(); else if (lights.isConnected) setTimeout(live, 120); };
    const show = (key, first) => {
      const n = +key.dataset.v, years = n < 50 ? n / 12 : 0, part = { 50: 'half', 75: 'three quarters', 100: 'all' }[n];
      press(key, keys); if (!first) live();
      if (!first) got.innerHTML = '<b>' + money(years ? n * 1600 : n * 2000) + ' for your family</b><span>' + (years ? 'That’s ' + key.firstChild.textContent + ' of $1,600 house payments, to use however they need.' : n === 100 ? 'That’s a whole $200,000 loan. They could pay it off, or keep up the payments.' : 'That’s ' + part + ' of a $200,000 loan. The rest of the loan would still be owed.') + '</span>';
      go.setAttribute('href', years ? 'price/#pay' : 'price/#loan');
      house.show(years ? (p, i) => i < n ? 1 : 0 : p => p.row < n / 25 ? 1 : 0, years ? n + ' of 36 window panes are lit, one for each month of payments.' : 'The house is lit ' + (n === 100 ? 'all the way up' : n + '% of the way up') + ', for ' + part + ' of the loan.');
    };
    keys.hidden = false; show($('[aria-pressed=true]', keys), true);
    keys.addEventListener('click', e => { const k = e.target.closest('button'); if (k) show(k); });
  }

  // Final expense: what a typical funeral takes, and what is left.
  const shelf = $('.a-shelf');
  if (shelf) {
    const groups = all('.a-keys', shelf), band = $('.a-band', shelf), tags = all('.a-tags b', shelf), got = $('.a-got span');
    const update = () => {
      const [cover, cost] = groups.map(g => +$('[aria-pressed=true]', g).dataset.v), left = money(cover - cost), kind = cost === 8300 ? 'a typical funeral with a viewing and burial' : 'a typical funeral with cremation';
      shelf.style.setProperty('--c', cover / 250 + '%'); shelf.style.setProperty('--f', cost / 250 + '%'); tags[0].textContent = money(cost); tags[1].textContent = left;
      got.textContent = 'A ' + money(cover) + ' policy is enough for ' + kind + ', with ' + left + ' left for medical bills, credit cards or travel.';
      band.setAttribute('aria-label', 'A ' + money(cover) + ' policy next to a typical ' + money(cost) + ' funeral, with ' + left + ' left over.');
    };
    for (const g of groups) { g.hidden = false; g.addEventListener('click', e => { const k = e.target.closest('button'); if (k) { press(k, g); update(); } }); }
  }

  // Which kind: three answers lead to one kind to look at first. The table under it follows the same rules.
  const quiz = $('.a-quiz');
  if (quiz) {
    const ASK = { worry: 'What worries you most?', long: 'How long do you need it?', health: 'Any health problems?' }, STEPS = Object.keys(ASK), me = {};
    const head = $('.a-q', quiz), answer = $('.a-answer', quiz), back = $('.a-back', quiz), worries = all('.a-worry', quiz), lead = $('.a-li .lead');
    const calm = matchMedia('(prefers-reduced-motion:reduce)');
    const PAGE = { house: ['mortgage-protection/', 'How mortgage protection works'], final: ['final-expenses/', 'How final expense works'], income: ['income-protection/', 'How family income coverage works'], sick: ['ohio.html', 'How living benefits work'] };
    // [what to look at first, why, which price]
    const kind = ({ worry, long, health }) => {
      const major = health === 'major', life = long === 'life';
      if (worry === 'house') return major ? ['whole life that covers the payments', 'After a heart attack, stroke, cancer or COPD, term life is hard to get. Whole life for 1, 2 or 3 years of payments is usually still available. It costs more, and many plans pay less if you die of an illness in the first two years.', '#pay']
        : life ? ['whole life that covers the payments', 'It gives your family 1, 2 or 3 years of house payments. The price never changes, and the policy lasts as long as you keep paying for it.', '#pay']
        : ['term life for the loan', 'It usually gives you the most coverage for the money, and the price stays the same for 15 to 30 years. If you’re past 65, whole life that covers a few years of payments often fits better.', '#loan'];
      if (worry === 'final') return major ? ['final expense', 'Try the health questions first, because that price is lower. If they rule you out, some plans ask none. Those cost more, and they usually don’t pay the full amount for an illness in the first two years or so.', '#final']
        : ['final expense', 'It’s a small whole life policy, so the price stays the same and it doesn’t expire while you keep paying. With a few health questions, the full amount usually counts from the first day.', '#final'];
      if (worry === 'income') return major ? ['a small whole life policy', 'After a heart attack, stroke, cancer or COPD, term life is hard to get. A smaller whole life policy is usually still available, at a higher price.', '#final', ['final-expense.html', 'How small whole life policies work']]
        : ['term life', life ? 'It costs less than whole life for the same amount, and your family may only need to replace your pay until the kids are grown. A small whole life policy next to it can cover the part that shouldn’t end.' : 'It can replace your pay for 15 to 30 years while the kids are growing up, and it costs less than whole life for the same amount.', '#family'];
      return major ? ['whole life', 'It’s usually still available after a major illness, at a higher price. Ask our team which plans can pay you early.', '']
        : [(life ? 'whole' : 'term') + ' life that has living benefits', 'Some policies can pay you part of the money early after a heart attack, stroke or cancer. Whatever you take comes out of what your family would get later, and what counts depends on the policy.', ''];
    };
    const draw = (step, focus) => {
      quiz.dataset.step = step; lead.hidden = step !== 'worry';
      worries.forEach(w => { const on = step !== 'worry' && w.dataset.v === me.worry; w.classList.toggle('on', on); w.classList.toggle('a-vt', w.dataset.v === me.worry); on ? w.setAttribute('aria-label', 'Change: ' + w.lastChild.textContent) : w.removeAttribute('aria-label'); });
      all('.a-opts', quiz).forEach(o => { o.hidden = o.dataset.for !== step; }); answer.hidden = step !== 'done';
      if (step === 'done') {
        const [name, why, price, page = PAGE[me.worry]] = kind(me), more = $('.a-more', answer);
        head.textContent = 'Start with ' + name; $('.a-why', answer).textContent = why; $('.go', answer).setAttribute('href', 'price/' + price); more.setAttribute('href', page[0]); more.textContent = page[1];
      } else head.textContent = ASK[step];
      back.replaceChildren(...STEPS.slice(1).filter(q => me[q] && (step === 'done' || STEPS.indexOf(q) < STEPS.indexOf(step))).map(q => {
        const b = document.createElement('button'), t = $('[data-for=' + q + '] [data-v=' + me[q] + '] b', quiz).textContent; b.type = 'button'; b.className = 'chip press'; b.textContent = 'Change: ' + t; b.addEventListener('click', () => go(q)); return b;
      })); back.hidden = !back.children.length;
      if (focus) head.focus({ preventScroll: true });
    };
    const go = step => { const change = () => draw(step, true); !calm.matches && document.startViewTransition ? document.startViewTransition(change) : change(); if (quiz.getBoundingClientRect().top < 0) quiz.scrollIntoView({ block: 'start' }); };
    for (const w of worries) w.setAttribute('role', 'button');
    quiz.addEventListener('keydown', e => { if (e.key === ' ' && e.target.matches('.a-worry')) { e.preventDefault(); e.target.click(); } });
    quiz.addEventListener('click', e => {
      const w = e.target.closest('.a-worry'), o = e.target.closest('.a-opt');
      if (w && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); if (w.classList.contains('on')) return go('worry'); me.worry = w.dataset.v; worries.forEach(x => x.classList.toggle('a-vt', x === w)); go(me.long ? me.health ? 'done' : 'health' : 'long'); }
      if (o) { me[o.parentNode.dataset.for] = o.dataset.v; go(me.health ? 'done' : 'health'); }
    });
  }

  // Ohio: one kind of illness at a time. Without this script all three are listed.
  const state = $('.a-state');
  if (state) {
    const ills = $('.a-ills', state), early = $('.a-early', state), calm = matchMedia('(prefers-reduced-motion:reduce)');
    const pick = (k, tapped) => { press(k, ills); if (tapped && !calm.matches) early.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.23,1,.32,1)' }); all('button', ills).forEach(b => { document.getElementById('a-' + b.dataset.v).hidden = b !== k; }); };
    ills.hidden = false; pick($('[aria-pressed=true]', ills)); ills.addEventListener('click', e => { const k = e.target.closest('button'); if (k) pick(k, true); });
  }
});


// Pages by b. Everything here only changes what is on the screen; nothing is saved or sent.
(() => {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];

  // About Matt: the clock hand follows the part of the call you open.
  const clock = $('.b-clock'), parts = all('.b-steps details');
  if (clock && parts.length) {
    const set = d => { const [a, b] = d.dataset.b.split(',').map(Number); clock.style.setProperty('--b-from', a); clock.style.setProperty('--b-to', b); };
    parts.forEach(d => d.addEventListener('toggle', () => { if (d.open) { parts.forEach(x => { if (x !== d) x.open = false; }); set(d); } }));
    set(parts.find(d => d.open) || parts[0]);
  }

  // Policy review: five taps, one window each. Lit means you know it. A question mark means ask.
  const five = $('.b-five'), items = all('.b-item');
  if (five && items.length === 5) {
    const list = items.map(x => ({ q: $('h3', x).textContent, h: x.dataset.h, t: x.dataset.t, ask: $('.b-askit span', x).textContent, a: x.dataset.a.split(',').map(y => y.split('|')) }));
    const q = $('.b-q', five), end = $('.b-end', five), say = $('.b-say5', five), send = $('.go', five), again = $('.b-again', five), back = $('.b-nav button', five), keys = all('.b-ans button', five), under = $('.under', five);
    const plain = send.getAttribute('href'), label = send.textContent; let at = 0, got = [], wait = 0;
    const join = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    const lamps = () => all('.b-w').forEach(w => { const k = +w.dataset.w; w.classList.toggle('b-yes', got[k] === 'yes'); w.classList.toggle('b-ask', got[k] === 'ask'); w.classList.toggle('b-cur', k === at); });
    const ask = () => {
      const x = list[at]; $('.b-qt', five).textContent = x.q; $('.b-qh', five).textContent = x.h; $('.b-nav span', five).textContent = 'Question ' + (at + 1) + ' of 5';
      keys.forEach((b, i) => { const a = x.a[i]; b.hidden = !a; if (a) { b.textContent = a[0]; b.dataset.b = a[1]; } });
      if (document.activeElement?.hidden) keys[0].focus({ preventScroll: true });
      back.hidden = !at; q.hidden = false; end.hidden = send.hidden = under.hidden = again.hidden = true; lamps();
    };
    const done = () => {
      const open = list.filter((x, i) => got[i] === 'ask'), lit = 5 - open.length;
      $('h2', end).textContent = lit === 5 ? 'All five windows are lit' : lit ? lit + ' of 5 windows ' + (lit === 1 ? 'is' : 'are') + ' lit' : 'Good time to ask';
      $('.b-then', end).textContent = lit === 5 ? 'You know what you have. Tell your family where the policy is, and check it again each year.' : 'Here are the questions to review with your insurer or our team.';
      $('ul', end).replaceChildren(...open.map(x => { const li = document.createElement('li'); li.textContent = x.ask; return li; }));
      const draft = 'Hi Beiling Agency, I have a life insurance policy I\'d like to go over. ' + (open.length ? 'I want to ask about ' + join(open.map(x => x.t)) + '. ' : 'I think it still fits, but I\'d like a second look. ') + 'When could we talk?';
      const text = window.beilingDraftWithSource?.(draft) ?? draft;
      $('.b-sms', end).textContent = text.replaceAll('\'', '’'); send.href = 'sms:+14704703871?body=' + encodeURIComponent(text); send.textContent = 'Text our team';
      q.hidden = true; end.hidden = send.hidden = under.hidden = again.hidden = false; at = -1; lamps(); $('h2', end).focus({ preventScroll: true });
    };
    const turn = () => { say.classList.add('b-off'); setTimeout(() => { at < 5 ? ask() : done(); say.classList.remove('b-off'); }, 150); };
    q.addEventListener('click', e => {
      const b = e.target.closest('.b-ans button'); if (!b || Date.now() < wait) return; wait = Date.now() + 260;
      got[at] = b.dataset.b; at++; lamps(); turn();
    });
    back.addEventListener('click', () => { if (at > 0) { at--; got.length = at; ask(); } });
    again.addEventListener('click', () => { at = 0; got = []; send.href = plain; send.textContent = label; ask(); keys[0].focus({ preventScroll: true }); });
    $('.b-rather span', five).hidden = false; under.textContent = 'Nothing you tap is saved or sent. You see the message before you send it.'; ask();
  }

  // PMI page: pick what happened, and the money goes where each kind of insurance sends it.
  const two = $('.b-two'), when = $('.b-when');
  if (two && when) {
    const sides = all('.b-side', two); when.hidden = false;
    when.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const now = b.dataset.b;
      all('button', when).forEach(x => x.setAttribute('aria-pressed', x === b));
      two.classList.add('b-still'); sides.forEach(x => x.classList.remove('b-paid', 'b-part')); void two.offsetWidth; two.classList.remove('b-still');
      sides.forEach((x, i) => { x.classList.toggle('b-paid', i ? now !== 'unpaid' : now === 'unpaid'); x.classList.toggle('b-part', !!i && now === 'sick'); $('p', x).textContent = x.dataset[now]; });
    });
  }

  // Family income: the mortgage plus one pane for every year of pay, on a scale that stretches only when it has to.
  const win = $('.b-win'), dial = k => document.getElementById('p-' + k);
  if (win && dial('inc')) {
    const cash = n => '$' + n.toLocaleString('en-US'), marks = all('.b-ax span'), owedKey = $('.b-k1 b'), payKey = $('.b-k2 b').firstChild, payNote = $('.b-k2 i'), payName = $('.b-k2 span');
    const draw = () => {
      const owed = dial('bal').valueAsNumber, pay = dial('inc').valueAsNumber, n = Math.max(5, 18 - dial('kid').valueAsNumber), all4 = owed + pay * n, top = all4 > 2.5e6 ? 5.6e6 : 2.5e6;
      $('.b-owed', win).style.setProperty('--w', owed / top * 100 + '%'); const p = $('.b-pay', win).style; p.setProperty('--w', pay * n / top * 100 + '%'); p.setProperty('--n', n);
      marks.forEach((m, i) => { const at = (i + 1) * (top > 3e6 ? 2e6 : 1e6); m.textContent = '$' + at / 1e6 + ' million'; m.style.setProperty('--x', at / top * 100 + '%'); });
      owedKey.textContent = cash(owed); payKey.textContent = cash(pay * n) + ' '; payName.textContent = n + ' years of income'; payNote.textContent = dial('kid').valueAsNumber > 13 ? 'the minimum' : 'to age 18';
      win.setAttribute('aria-label', cash(owed) + ' for the mortgage plus ' + n + ' years of income at ' + cash(pay) + ' a year');
    };
    ['inc', 'kid', 'bal'].forEach(k => dial(k).addEventListener('input', draw)); addEventListener('pageshow', draw); draw();
    const sum = $('.b-sum'); if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => sum.classList.toggle('b-stuck', !e.isIntersecting && e.boundingClientRect.top < 0)).observe($('.b-fam .intro'));
  }
})();

// Free tools: a pane lights for each answer, and the picture at the top of a sheet follows what is typed. Nothing is saved or sent.
(() => {
  'use strict';
  const light = (panes, on) => panes.forEach((p, i) => p.classList.toggle('on', Boolean(on[i])));
  for (const list of document.querySelectorAll('.c-list')) {
    const boxes = [...list.querySelectorAll('input')], panes = list.querySelectorAll('.c-strip i');
    const show = () => light(panes, boxes.map(b => b.checked)); list.addEventListener('change', show); addEventListener('pageshow', show); show();
  }

  const sheet = document.querySelector('#worksheet.c-desk'); if (!sheet) return;
  const id = x => document.getElementById(x), get = q => sheet.querySelector(q), all = q => [...sheet.querySelectorAll(q)], put = (el, words) => { if (el.textContent !== words) el.textContent = words; };
  const fields = all('.fill input'), panes = all('.c-strip i'), prog = get('.c-prog'), said = get('.c-prog [role=status]');
  const quick = all('.c-quick'), parts = v => v.split(/,\s*/).filter(Boolean), same = (a, b) => a.toLowerCase() === b.toLowerCase();
  // One year from today, for the next review date.
  const ahead = () => { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
  const words = b => b.textContent === 'A year from today' ? ahead() : b.textContent, number = t => Number(t.replace(/[^\d.]/g, '')), short = t => t.replace(/\.00$/, '');

  function draw() {
    const on = fields.map(f => f.value.trim() !== '' && f.getAttribute('aria-invalid') !== 'true'), n = on.filter(Boolean).length;
    light(panes, on); fields.forEach((f, i) => f.closest('.fill').classList.toggle('c-lit', on[i]));
    put(said, n === fields.length ? 'All ' + n + ' done' : n + ' of ' + fields.length + ' done');
    for (const row of quick) { const v = id(row.dataset.for).value, has = [v, ...parts(v)]; for (const b of row.children) b.setAttribute('aria-pressed', has.some(x => same(x, words(b)))); }
    for (const el of all('[data-from]')) { const v = id(el.dataset.from).value.trim(); put(el, v || el.dataset.empty); el.classList.toggle('c-empty', !v); }
    // The house on the payoff sheet fills up by the share already covered. family-kit.js does the sums, this only draws them.
    const left = id('c-left'); if (!left) return;
    const gap = id('item-21').textContent, ready = gap !== '—', owed = ready ? number(id('item-02').value) : 0, counted = id('item-20').textContent, have = ready ? number(counted) : 0;
    left.hidden = !ready; put(left, ready ? short(gap) : ''); put(get('.c-now b'), ready ? short(gap) : ''); prog.classList.toggle('c-ready', ready); sheet.classList.toggle('c-sum', ready);
    sheet.style.setProperty('--have', ready ? Math.min(1, have / owed) : 0);
    put(id('c-of'), !ready ? 'Type the payoff amount and the house fills in.' : have >= owed ? 'The money you counted covers the payoff.' : have ? 'after the ' + short(counted) + ' you counted' : 'Now add the money set aside for the house.');
    for (const f of all('[data-money]')) id(f.getAttribute('aria-describedby')).hidden = f.getAttribute('aria-invalid') !== 'true';
  }

  if (matchMedia('(hover:hover) and (pointer:fine)').matches) put(get('.c-dev'), 'computer'); else if (innerWidth > 679) put(get('.c-dev'), 'tablet');
  prog.hidden = false; for (const row of quick) row.hidden = false;
  // family-kit.js listens on the sheet, so listening on the page means its sums are already done.
  document.addEventListener('input', draw); addEventListener('pageshow', () => setTimeout(draw));
  sheet.addEventListener('click', e => {
    if (e.target.closest('#erase')) return draw();
    const b = e.target.closest('.c-quick button'); if (!b) return;
    const f = id(b.parentNode.dataset.for), w = words(b), has = parts(f.value), at = has.findIndex(x => same(x, w));
    f.value = w.includes(',') ? (f.value === w ? '' : w) : (at < 0 ? [...has, w] : has.filter((x, i) => i !== at)).join(', '); f.dispatchEvent(new Event('input', { bubbles: true }));
  });
  // The Next key on a phone keyboard goes to the next box.
  sheet.addEventListener('keydown', e => { const i = fields.indexOf(e.target); if (e.key === 'Enter' && i >= 0 && !e.isComposing) { e.preventDefault(); (fields[i + 1] || get('.print-sheet')).focus(); } });
  const stub = get('.c-stub'); if (stub && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => prog.classList.toggle('c-past', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(stub);
  draw();
})();

// Answers hub and articles. Every answer is already on the page in plain text; this only filters it, sorts it or draws it. Nothing is saved or sent.
(() => {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];
  all('.d-js, .d-find, .d-doors, .d-calc, .d-when, .d-lanes, .d-take').forEach(e => { e.hidden = false; });
  const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', b === on));

  // On a phone the part that changed can sit below the screen, so bring it up after a tap.
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), bring = (e, block) => e.scrollIntoView({ block, behavior: calm.matches ? 'auto' : 'smooth' });

  // Hub: type a word, or light one of the four panes.
  const q = $('#d-q');
  if (q) {
    const skip = new Set('a an the is are my i im me to do does did what if how of on in for can get got and or it with will would you your need about'.split(' '));
    const flat = s => s.toLowerCase().replace(/[’']/g, ''), panes = all('.d-pane'), groups = all('.d-group'), items = all('.d-qa');
    const text = new Map(items.map(e => [e, ' ' + flat(e.textContent + ' ' + e.dataset.k + ' ' + $('h2', e.closest('.d-group')).textContent).replace(/[^a-z0-9]+/g, ' ')]));
    const tally = $('.d-tally'), say = $('[role=status]', tally), none = $('.d-none'); let pick = null;
    const show = () => {
      const words = flat(q.value).split(/[^a-z0-9]+/).filter(w => w && !skip.has(w)).map(w => w.length > 3 ? w.replace(/(ing|es|s|e)$/, '') : w); let n = 0;
      for (const e of items) { const ok = words.length ? words.every(w => text.get(e).includes(' ' + w)) : !pick || e.closest('.d-group').id === pick; e.hidden = !ok; n += ok; }
      let first = true; for (const g of groups) { g.hidden = !$('.d-qa:not([hidden])', g); g.classList.toggle('d-first', first && !g.hidden); if (!g.hidden) first = false; }
      none.hidden = n > 0; tally.hidden = !words.length && !pick;
      say.textContent = tally.hidden ? '' : n === 1 ? '1 answer' : n + ' answers';
      for (const p of panes) p.setAttribute('aria-pressed', !words.length && p.hash === '#' + pick);
    };
    for (const p of panes) {
      p.setAttribute('role', 'button');
      p.addEventListener('click', e => { e.preventDefault(); const id = p.hash.slice(1); pick = pick === id && !q.value ? null : id; q.value = ''; show(); if (pick && tally.getBoundingClientRect().top > innerHeight * .55) bring($('.d-window'), 'start'); });
      p.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); p.click(); } });
    }
    q.addEventListener('input', () => { pick = null; show(); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') q.blur(); });
    $('.d-every').addEventListener('click', () => { q.value = ''; pick = null; show(); q.focus({ preventScroll: true }); });
    if (groups.some(g => '#' + g.id === location.hash)) pick = location.hash.slice(1);
    addEventListener('pageshow', show); show();
  }

  // Doors and lanes: one tap opens one panel.
  for (const [group, key] of [['.d-doors', 'path'], ['.d-lanes', 'lane']]) {
    const box = $(group); if (!box) continue;
    const buttons = all('button', box), open = b => { press(buttons, b); buttons.forEach(x => { document.getElementById(x.dataset[key]).hidden = x !== b; }); };
    open(buttons[0]);
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; box.parentElement.classList.add('d-moved'); open(b); const p = document.getElementById(b.dataset[key]); if (p.getBoundingClientRect().bottom > innerHeight) bring(p, 'nearest'); });
  }

  // How much: what you owe, less what you have. The windows light for the part you already have.
  const owe = $('#d-owe');
  if (owe) {
    const years = $('#d-years'), have = $('#d-have'), panes = all('.d-p'), gap = $('#d-gap'), of = $('#d-of'), term = $('#d-term'), half = $('#d-half');
    const read = t => { const s = t.replace(/[$,\s]/g, ''); return /^\d{1,8}(\.\d{1,2})?$/.test(s) ? Math.round(Number(s)) : null; }, money = n => '$' + n.toLocaleString('en-US');
    const update = () => {
      const o = read(owe.value), h = have.value.trim() ? read(have.value) : 0, y = /^\d{1,2}$/.test(years.value.trim()) ? Number(years.value) : null;
      owe.setAttribute('aria-invalid', !o); have.setAttribute('aria-invalid', h === null); years.setAttribute('aria-invalid', !y);
      const ok = o && h !== null, left = ok ? Math.max(0, o - h) : 0, lit = ok ? Math.min(40, h >= o ? 40 : Math.min(39, Math.round(h / o * 40))) : 0;
      panes.forEach((p, i) => p.classList.toggle('d-on', i < lit));
      gap.textContent = ok ? money(left) : 'Check the numbers'; of.textContent = !ok ? 'Type amounts like 200,000.' : left ? 'of coverage would close the gap' : 'left to cover. What you have is at least as much as the loan.';
      const lo = Math.max(10, Math.floor(y / 5) * 5), hi = Math.min(30, Math.max(10, Math.ceil(y / 5) * 5));
      term.textContent = !ok || !left || !y ? '' : lo >= hi ? 'Start with a ' + hi + '-year term.' : 'Start with a ' + lo + ' or ' + hi + '-year term.';
      const part = ok ? Math.max(0, Math.round(o / 2) - h) : 0; half.textContent = part ? 'Covering half the loan instead? ' + money(part) + '.' : '';
    };
    for (const f of [owe, years, have]) f.addEventListener('input', update);
    for (const f of [owe, have]) f.addEventListener('blur', () => { const n = read(f.value); if (n !== null) f.value = money(n); });
    addEventListener('pageshow', update); update();
  }

  // Thirty years: slide to a year, see who gets what.
  const year = $('#d-year');
  if (year) {
    const three = $('.d-three'), says = all('p', three), out = $('#d-year-say');
    const update = () => { const y = Number(year.value); three.style.setProperty('--y', y); out.textContent = y; year.setAttribute('aria-valuetext', 'Year ' + y); for (const p of says) p.textContent = y > 20 ? p.dataset.b : p.dataset.a; };
    year.addEventListener('input', update); addEventListener('pageshow', update); update();
  }

  // One policy: use some early and the family's window loses that many panes.
  const take = $('.d-take');
  if (take) {
    const you = all('[data-side=you] i'), them = all('[data-side=them] i'), say = $('.d-pay'), buttons = all('button', take);
    const words = { 0: 'Never used, all of it goes to your family.', 3: 'Take a quarter early and about three quarters is left for your family.', 6: 'Take half early and about half is left for your family.' };
    take.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const n = Number(b.dataset.take); press(buttons, b); say.textContent = words[n];
      you.forEach((p, i) => { p.className = i < n - 1 ? 'd-on' : i === n - 1 ? 'd-cut' : ''; }); them.forEach((p, i) => { p.className = i < 12 - n ? 'd-on' : ''; });
      if (say.getBoundingClientRect().bottom > innerHeight) bring(say, 'nearest');
    });
  }
})();


// Keep the text option when there is no confirmed Google destination.
(() => {
  const link = document.querySelector('.feedback-link');
  if (!link || !window.beilingFeedback) return;
  const { googleReviewUrl, reviews } = window.beilingFeedback;
  if (/^https:\/\/(?:g\.page\/r\/[\w-]+\/review|search\.google\.com\/local\/writereview\?placeid=[\w-]+|maps\.app\.goo\.gl\/[\w-]+)\/?$/.test(googleReviewUrl)) {
    link.href = googleReviewUrl;
    link.rel = 'noreferrer';
    link.textContent = 'Leave a Google Review';
  }
  if (!Array.isArray(reviews)) return;
  const notes = document.querySelector('.client-notes');
  for (const review of reviews) {
    if (review?.verified !== true || ![review.quote, review.by].every(s => typeof s === 'string' && s.trim())) continue;
    const figure = document.createElement('figure');
    const quote = document.createElement('blockquote');
    const by = document.createElement('figcaption');
    quote.textContent = review.quote;
    by.textContent = review.by;
    figure.append(quote, by);
    notes.append(figure);
    notes.hidden = false;
  }
})();

// Animate on entry only. The resting markup is always readable, even without JS.
(() => {
  const strip = document.querySelector('.credentials ul');
  if (!window.matchMedia || (!strip && !document.querySelector('main[data-guide]'))) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.append(progress);

  // Home: scrolling moves the license cards left a whole set at a time, and drifts the state names to the right.
  const rail = strip?.parentElement, names = document.querySelector('.names');
  let frame = 0, observer;
  const clamp = n => Math.min(1, Math.max(0, n));
  function paint() {
    frame = 0;
    const range = document.documentElement.scrollHeight - innerHeight;
    if (strip) {
      const rect = strip.getBoundingClientRect();
      const slide = (el, at) => { el.style.transform = 'translate3d(' + (-at).toFixed(1) + 'px,0,0)'; };
      const room = Math.max(0, strip.scrollWidth - rail.clientWidth), cards = strip.children, last = cards.length - 1;
      const pitch = last > 0 ? (cards[last].offsetLeft - cards[0].offsetLeft) / last : 0, set = pitch * Math.max(1, Math.floor(rail.clientWidth / pitch)), moves = set > 0 ? Math.ceil((room - 2) / set) : 0;
      // The first cards hold until the row is well up the screen, and the last ones arrive before it leaves.
      const start = Math.min(innerHeight * .5, rect.top + scrollY), end = innerHeight * .06;
      const position = clamp((start - rect.top) / Math.max(1, start - end));
      slide(strip, moves > 0 ? Math.min(room, Math.min(moves, Math.floor(position * (moves + 1))) * set) : 0);
      if (names) {
        const band = names.getBoundingClientRect(), travel = Math.min(Math.max(0, names.scrollWidth - rail.clientWidth), Math.max(380, rail.clientWidth * .4));
        slide(names, (1 - clamp((innerHeight - band.top) / (innerHeight + band.height))) * travel);
      }
    }
    progress.style.transform = 'scaleX(' + clamp(scrollY / Math.max(1, range)) + ')';
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function configure() {
    if (reduced.matches) {
      observer?.disconnect();
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      frame = 0;
      for (const el of [strip, names]) if (el) el.style.transform = '';
      rail?.classList.remove('drives');
      progress.style.transform = '';
      return;
    }
    if (rail) { rail.scrollLeft = 0; rail.classList.add('drives'); }
    // A second set of names keeps the row full on wide screens.
    if (names?.children.length === 10) names.append(...[...names.children].map(el => el.cloneNode(true)));
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    schedule();
    if (!('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        // Only the home page styles glide-wait. It hides what is still below the screen, and only once this observer is running.
        if (!entry.isIntersecting) {
          if (entry.boundingClientRect?.top > 0) entry.target.classList.add('glide-wait');
          continue;
        }
        observer.unobserve(entry.target);
        if (!reduced.matches && (entry.boundingClientRect.top > 0 || strip)) entry.target.classList.add('glide-in');
      }
    }, strip ? { rootMargin: '0px 0px -7% 0px' } : {});
    document.querySelectorAll('.credentials li, .sec > h2, .a-pick, .steps3 li, #exact h2, .feedback > div:first-child, .feedback h3, .feedback li, .client-notes figure, .s-band h2, .s-four a, .kinds h2, .rows a' + (strip ? ', #exact img, #exact li, .ways a, .board .doc.wide, .board table, .s-six li, .faq details' : '')).forEach(el => observer.observe(el));
  }
  reduced.addEventListener?.('change', configure);
  configure();
})();
