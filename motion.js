// Shared motion layer (pairs with motion.css): varied scroll reveals, media entrances, section seams, parallax, a
// desktop-only cursor spotlight, a tap ripple and press-tilt on touch screens, scroll-drawn step timelines, calculator
// figures that roll to each new value and a fallback page transition. No libraries. The page
// is complete without this file: content is hidden only here and only while it is off the screen. Entrances replay
// whenever a block is scrolled back to, in either direction (never on /price/). Reduced
// motion gets a lite version (plain fades, no movement). The home page keeps its own GSAP choreography in
// home-motion.js, so it only gets the cursor, tap and page-transition layers from here.
(() => {
  'use strict';
  if (!window.matchMedia) return;
  const doc = document, root = doc.documentElement, all = q => [...doc.querySelectorAll(q)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const home = Boolean(doc.querySelector('.h-walk'));

  const SKIP = 'header, footer, dialog, [popover], .bar, .house, .hand, .windows, [data-in], .no-motion';
  const SECTIONS = '.board > .sec, .cty-sec, .kinds, .ask';
  const HEADS = '.sec > h2, .cty-sec h2, .kinds > h2, .ask h2';
  const BLOCKS = '.sec > h2, .sec .doc > *, .sec > table, .sec > div > table, .cty-sec h2, .cty-say, .cty-wide, .kinds > h2, .kinds > table, .kinds .go, .faq details, .ask h2, .ask ol > li, .ask .ways, .d-strip, .feet';
  const CARDS = '.rows a, .cty-sheet, .cty-big, .d-three > *';
  const MEDIA = '.ask > img, figure img, .board img, .sec img';
  const PARALLAX = '[data-parallax], .ask > img';
  const GLOW = '.go, .press, .ba-btn, .choice, .tap, .rows a, .a-pick, .quote-options a, .h-path, .h-for a';
  const TAP = '.go, .press, .ba-btn, .rows a, .quote-options a, .h-path, .h-for a, .h-ten a, .ways a';
  const PULL = '.go, .ba-btn';
  const TILT = '.h-path, .rows a, .f-paths a, .f-tool, .f-tool-list > a, .h-for a';
  const CUE = 'main a.go[href*="price/"]';
  const usable = el => !el.closest(SKIP);
  // Entrances replay whenever a block is scrolled back to, in either direction. /price/ (#tool) stays still and instant.
  const REPLAY = !doc.querySelector('#tool');

  if (!home && 'IntersectionObserver' in window) { reveal(); if (!calm.matches) { seams(); parallax(); } }
  if ('IntersectionObserver' in window) { family(); timeline(); }
  cursor();
  touch();
  leave();
  cue();
  roll();

  // (10) Timelines (How it works on the home page and the steps on every family page): a brass line draws down the
  // rail with the scroll itself (so it also undraws scrolling back up), each node lights as the line reaches it, and
  // steps that were off the screen come in from alternating sides while their picture opens from a mask. Native scrolling: nothing is pinned. On wide
  // screens the home page walks its steps sideways instead (home-motion.js), so its list is left alone there.
  function timeline() {
    const lists = all('[data-mo="timeline"]').filter(usable);
    if (!lists.length || calm.matches) return;
    // At 960px and wider the home steps sit in a row (walked sideways when the window is tall enough), so the
    // vertical line is only for its single-column layout.
    const wide = matchMedia('(min-width: 960px)');
    const live = new Set(), made = new Map();
    let frame = 0;
    const draw = () => {
      frame = 0;
      const line = innerHeight * .62;
      for (const t of live) {
        const box = t.list.getBoundingClientRect();
        t.fill.style.transform = 'scaleY(' + Math.max(0, Math.min(1, (line - box.top) / Math.max(1, box.height))).toFixed(4) + ')';
        for (const step of t.steps) {
          const { top, bottom = top + 1 } = step.getBoundingClientRect();
          if (top + 28 < line && bottom > 0) step.classList.add('mo-lit');
          // A step that has left the screen completely, above or below, waits again, so it lights up and slides in
          // once more the next time the line reaches it, scrolling down or back up. Visible steps are never re-hidden.
          else if (REPLAY && (top > innerHeight || bottom < 0)) rearm(step);
        }
      }
    };
    const rearm = step => { step.classList.add('mo-later'); step.classList.remove('mo-lit'); };
    const tick = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const watch = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        const t = made.get(target);
        if (!t) continue;
        if (isIntersecting) live.add(t);
        else { live.delete(t); if (REPLAY) t.steps.forEach(rearm); }   // the whole list is off the screen
      }
      tick();
    });
    const build = list => {
      if (made.has(list) || (wide.matches && list.closest('.h-walk'))) return;
      const fill = doc.createElement('span');
      fill.className = 'mo-rail';
      fill.setAttribute('aria-hidden', 'true');
      const steps = [...list.children], edge = innerHeight * .95;
      steps.forEach((step, i) => {
        step.classList.add(i % 2 ? 'mo-from-r' : 'mo-from-l');
        // Only steps still below the screen may start hidden; anything already in view stays exactly as it is.
        if (step.getBoundingClientRect().top > edge) step.classList.add('mo-later');
      });
      list.prepend(fill);
      list.classList.add('mo-timeline');
      made.set(list, { list, fill, steps });
      watch.observe(list);
    };
    const undo = list => {
      const t = made.get(list);
      if (!t) return;
      watch.unobserve(list); live.delete(t); made.delete(list);
      t.fill.remove();
      list.classList.remove('mo-timeline');
      t.steps.forEach(s => s.classList.remove('mo-from-l', 'mo-from-r', 'mo-later', 'mo-lit'));
    };
    lists.forEach(build);
    addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', tick, { passive: true });
    // Keyboard users never land on a step that hasn't arrived yet, and paper gets the resting timeline.
    doc.addEventListener('focusin', e => e.target.closest?.('.mo-later')?.classList.add('mo-lit'));
    addEventListener('beforeprint', () => lists.forEach(undo));
    wide.addEventListener?.('change', () => lists.forEach(list => list.closest('.h-walk') && (wide.matches ? undo(list) : build(list))));
    calm.addEventListener?.('change', () => calm.matches && lists.forEach(undo));
  }

  // (12) Calculator results roll to each new value: the figure slides up into place whenever an answer changes. The
  // words themselves are written by the calculator; this only moves them, and it never runs on /price/.
  function roll() {
    if (calm.matches || !('MutationObserver' in window) || doc.querySelector('#tool')) return;
    for (const el of all('#result, .f-figures .f-number, .f-cost strong, #out-val').filter(usable)) {
      new MutationObserver(() => {
        if (el.classList.contains('mo-roll')) return;
        el.classList.add('mo-roll');
        setTimeout(() => el.classList.remove('mo-roll'), 460);
      }).observe(el, { childList: true, characterData: true, subtree: true });
    }
  }

  // (8) Attention cue: the first time each "get my price" button is well on screen, after its own entrance, one brass
  // sheen crosses it and it lifts a hair. Once per button per page view: no loops, no pulsing. Reduced motion skips it.
  function cue() {
    if (calm.matches || !('IntersectionObserver' in window) || doc.querySelector('#tool')) return;   // /price/ stays still
    // Local page heroes reuse the .house class, so this checks only for the fixed chrome, not the whole SKIP list.
    const buttons = all(CUE).filter(el => !el.closest('header, footer, dialog, [popover], .bar'));
    if (!buttons.length) return;
    const seen = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        target.classList.add('mo-cue');
        target.addEventListener('animationend', e => { if (e.target === target && e.animationName === 'mo-cue-lift') target.classList.remove('mo-cue'); });
      }
    }, { threshold: .75 });
    buttons.forEach(el => seen.observe(el));
  }

  // Entrances in both directions, shared by reveal() and family(). A block waits only while it is still off the screen,
  // comes in as it arrives (several at a time, in reading order), and cleans up once it has landed. Then, unless this
  // is /price/, it re-arms the moment it has left the screen completely, above or below, so it comes in again the
  // next time it is scrolled to, going down or back up. Its hidden state is only ever applied off screen, so nothing
  // you can see is ever hidden again, and nothing moves the layout. Focus and printing show everything at once.
  function entrances({ margin, gap, cap, long, kind }) {
    const waiting = new Set(), blocks = new Set();
    let batch = [], frame = 0;
    const land = el => {
      el.classList.remove('mo-wait', 'mo-in', ...kind(el));
      el.style.removeProperty('--mo-d');
    };
    const wait = el => {
      el.moRun = (el.moRun || 0) + 1;
      el.classList.remove('mo-in');
      el.classList.add('mo-wait', ...kind(el));
      waiting.add(el);
    };
    const show = (el, delay) => {
      if (!waiting.has(el) || el.classList.contains('mo-in')) return;
      waiting.delete(el);
      if (!REPLAY) seen.unobserve(el);
      el.style.setProperty('--mo-d', delay + 'ms');
      el.classList.add('mo-in');
      const run = el.moRun;
      setTimeout(() => { if (el.moRun === run && !waiting.has(el)) land(el); }, delay + long(el));
    };
    const flush = () => {
      frame = 0;
      batch.filter(el => waiting.has(el)).sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1).forEach((el, i) => show(el, Math.min(i, cap) * gap));
      batch = [];
    };
    const seen = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) batch.push(target);
      if (batch.length && !frame) frame = requestAnimationFrame(flush);
    }, { rootMargin: '0px 0px ' + margin + ' 0px' });
    // Fully off the screen (no margin at all): the only place a block is ever put back to waiting.
    const gone = REPLAY && new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) if (!isIntersecting && !waiting.has(target)) wait(target);
    });
    const add = (el, hidden) => {
      blocks.add(el);
      if (hidden) { wait(el); seen.observe(el); }
      else if (REPLAY) seen.observe(el);
      if (gone) gone.observe(el);
    };
    doc.addEventListener('focusin', e => { const el = e.target.closest?.('.mo-wait'); if (el && blocks.has(el)) show(el, 0); });
    addEventListener('beforeprint', () => {
      seen.disconnect(); gone && gone.disconnect();
      [...waiting].forEach(el => { waiting.delete(el); land(el); });
    });
    return add;
  }

  // (4) + (6): blocks rise, cards settle and pictures open from a soft crop, a few at a time.
  function reveal() {
    const kinds = new Map();
    for (const [q, kind] of [[MEDIA, 'mo-media'], [CARDS, 'mo-card'], [HEADS, 'mo-head'], [BLOCKS, '']]) {
      for (const el of all(q)) if (!kinds.has(el) && usable(el)) kinds.set(el, kind);
    }
    let side = 0;
    const nested = el => { for (let p = el.parentElement; p; p = p.parentElement) if (kinds.has(p)) return true; return false; };
    const edge = innerHeight * .95, turn = new Set();
    const add = entrances({ margin: '-8%', gap: 70, cap: 6, long: () => 1100, kind: el => [kinds.get(el), turn.has(el) && 'mo-r'].filter(Boolean) });
    for (const [el, kind] of kinds) {
      if (nested(el)) continue;
      // Cards take turns coming in from the left and from the right.
      if (kind === 'mo-card' && side++ % 2) turn.add(el);
      // Anything already on screen (or not laid out) is left exactly as it is until it has scrolled away.
      add(el, el.getBoundingClientRect().top >= edge);
    }
  }

  // (9) Family pages: each block names its own entrance in data-mo, so a page never repeats one move. draw (kicker
  // lines and dividers wipe on), lines (headline lines rise out of a mask one by one), up, float (rises and settles from
  // a slight turn), wipe and blind (pictures uncover like a curtain), open (dark sections open out from an inset card),
  // stagger (children arrive in turn), left and right. Same rules as reveal(): only things off the screen ever wait,
  // they come in again whenever they are scrolled back to, and focus or printing shows everything at once.
  // frame (a film still opens out of an inset frame and settles back from a zoom, then its play badge rises), trace
  // (a row of links arrives in turn while each icon draws itself) and aperture (Matt's portrait opens like a lens).
  // The page opening (the first section) is choreographed by brand.css on load, so it is never touched here.
  function family() {
    const KINDS = ['draw', 'lines', 'up', 'float', 'wipe', 'open', 'stagger', 'blind', 'left', 'right', 'frame', 'trace', 'aperture'];
    const list = all('[data-mo]').filter(el => usable(el) && KINDS.includes(el.dataset.mo) && !el.closest('main > section:first-child'));
    if (!list.length) return;
    const edge = innerHeight * .95;
    const add = entrances({ margin: '-10%', gap: 90, cap: 5, long: el => (el.moLong || 0) + 1300, kind: el => ['mo-' + el.dataset.mo] });
    // Splits a headline at its <br>s into masked lines. The words and their order never change.
    const split = el => {
      const lines = [[]];
      for (const node of [...el.childNodes]) node.nodeName === 'BR' ? (node.remove(), lines.push([])) : lines.at(-1).push(node);
      lines.filter(l => l.length).forEach((nodes, i) => {
        const outer = doc.createElement('span'), inner = doc.createElement('span');
        outer.className = 'mo-line'; inner.className = 'mo-li'; inner.style.setProperty('--i', i);
        el.insertBefore(outer, nodes[0]); outer.append(inner); inner.append(...nodes);
      });
      el.moLong = lines.length * 110;
    };
    for (const el of list) {
      const hidden = el.getBoundingClientRect().top >= edge;
      // A block already on screen is left exactly as it is; it is only prepared when it can come back later.
      if (!hidden && !REPLAY) continue;
      const kind = el.dataset.mo;
      if (kind === 'lines') split(el);
      if (kind === 'stagger') { [...el.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 8))); el.moLong = Math.min(el.children.length, 9) * 80; }
      if (kind === 'trace') { [...el.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 8))); el.moLong = Math.min(el.children.length, 9) * 130 + 700; }
      if (kind === 'frame') el.moLong = 900;
      add(el, hidden);
    }
  }

  // (1): a fine seam opens across the top of each section after the first as it arrives.
  function seams() {
    const list = all(SECTIONS).filter(el => usable(el) && getComputedStyle(el).backgroundImage === 'none');
    const open = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) { open.unobserve(target); target.classList.add('mo-open'); }
    }, { rootMargin: '0px 0px -12% 0px' });
    for (const el of list.slice(1)) { el.classList.add('mo-seam'); open.observe(el); }
    calm.addEventListener?.('change', () => calm.matches && list.forEach(el => el.classList.remove('mo-seam')));
  }

  // (3): slow, composited depth on accent pictures. Only visible items are measured, at most once a frame.
  function parallax() {
    const items = all(PARALLAX).filter(usable);
    if (!items.length) return;
    const live = new Set(), shift = new WeakMap();
    let frame = 0;
    const draw = () => {
      frame = 0;
      const h = innerHeight, reach = innerWidth < 960 ? 22 : 28;
      for (const el of live) {
        const box = el.getBoundingClientRect(), top = box.top - (shift.get(el) || 0);
        const p = Math.max(-1, Math.min(1, (top + box.height / 2 - h / 2) / (h / 2 + box.height / 2)));
        const y = -p * reach * (Number(el.dataset.parallax) || 1);
        shift.set(el, y);
        el.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)';
      }
    };
    const tick = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const watch = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        isIntersecting ? live.add(target) : live.delete(target);
        target.classList.toggle('mo-live', isIntersecting);
      }
      tick();
    });
    for (const el of items) { el.classList.add('mo-px'); watch.observe(el); }
    addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', tick, { passive: true });
    const stop = () => {
      watch.disconnect(); live.clear(); cancelAnimationFrame(frame);
      removeEventListener('scroll', tick); removeEventListener('resize', tick);
      for (const el of items) { el.style.transform = ''; el.classList.remove('mo-px', 'mo-live'); }
    };
    addEventListener('beforeprint', stop);
    calm.addEventListener?.('change', () => calm.matches && stop());
  }

  // (5): a spotlight under the pointer on buttons and cards, and a few pixels of lean on primary buttons.
  // Mouse and trackpad only. It changes classes and custom properties, never pointer events or the hit area.
  function cursor() {
    const ready = new WeakSet();
    let hot = null, last = null, frame = 0, on = false;
    const leave = () => {
      if (!hot) return;
      hot.classList.remove('mo-hot');
      hot.style.setProperty('--mo-tx', '0px');
      hot.style.setProperty('--mo-ty', '0px');
      hot = null;
    };
    const prepare = el => {
      if (ready.has(el)) return;
      ready.add(el);
      if (getComputedStyle(el).backgroundImage === 'none') el.classList.add('mo-glow');
      if (el.matches(PULL)) el.classList.add('mo-pull');
    };
    const paint = () => {
      frame = 0;
      const e = last, el = e.target.closest?.(GLOW);
      if (el !== hot) {
        leave();
        if (!el || el.disabled || !usable(el) && !el.closest('header, .bar')) return;
        prepare(el);
        hot = el;
        el.classList.add('mo-hot');
      }
      const box = hot.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      hot.style.setProperty('--mx', x.toFixed(1) + 'px');
      hot.style.setProperty('--my', y.toFixed(1) + 'px');
      if (hot.classList.contains('mo-pull') && box.width && box.height) {
        hot.style.setProperty('--mo-tx', ((x / box.width - .5) * 6).toFixed(2) + 'px');
        hot.style.setProperty('--mo-ty', ((y / box.height - .5) * 4).toFixed(2) + 'px');
      }
    };
    const move = e => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      last = e;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const out = e => { if (!e.relatedTarget) leave(); };
    const set = () => {
      const want = fine.matches && !calm.matches;
      if (want === on) return;
      on = want;
      if (on) {
        doc.addEventListener('pointermove', move, { passive: true });
        doc.addEventListener('pointerout', out, { passive: true });
      } else {
        doc.removeEventListener('pointermove', move);
        doc.removeEventListener('pointerout', out);
        cancelAnimationFrame(frame); frame = 0; leave();
      }
    };
    set();
    fine.addEventListener?.('change', set);
    calm.addEventListener?.('change', set);
    addEventListener('blur', leave);
  }

  // (7) Touch screens: iOS only shows :active press states when the page listens for touches, and a brass ripple
  // spreads from the tap point on buttons and cards. Never on the bar, header, dialogs or the estimator.
  // (11) Cards also tilt toward the thumb while pressed and spring back when it lifts, like picking up a print.
  function touch() {
    doc.addEventListener('touchstart', () => {}, { passive: true });
    let held = null, wait = 0;
    const release = () => {
      clearTimeout(wait);
      if (!held) return;
      const el = held;
      held = null;
      if (!el.style.transform) return;
      el.style.transition = 'transform .7s cubic-bezier(.34,1.56,.64,1)';
      el.style.transform = '';
      clearTimeout(el.moTilt);
      el.moTilt = setTimeout(() => el.style.removeProperty('transition'), 720);
    };
    doc.addEventListener('pointerup', release, { passive: true });
    doc.addEventListener('pointercancel', release, { passive: true });
    doc.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || calm.matches) return;
      const card = e.target.closest?.(TILT);
      if (card && usable(card) && card.getBoundingClientRect) {
        const box = card.getBoundingClientRect(), x = (e.clientX - box.left) / (box.width || 1) - .5, y = (e.clientY - box.top) / (box.height || 1) - .5;
        release();
        held = card;
        // A short wait, so a finger that is really starting a scroll or a swipe never makes the card wobble.
        wait = setTimeout(() => {
          if (held !== card) return;
          clearTimeout(card.moTilt);
          card.style.transition = 'transform .16s ease-out';
          card.style.transform = 'perspective(900px) rotateX(' + (-y * 7).toFixed(2) + 'deg) rotateY(' + (x * 9).toFixed(2) + 'deg) scale(.985)';
        }, 80);
      }
      const el = e.target.closest?.(TAP);
      if (!el || el.disabled || !usable(el)) return;
      if (!el.classList.contains('mo-tap') && getComputedStyle(el).backgroundImage !== 'none') return;
      const box = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - box.left).toFixed(1) + 'px');
      el.style.setProperty('--my', (e.clientY - box.top).toFixed(1) + 'px');
      el.classList.remove('mo-tap');
      void el.offsetWidth; // restart the ripple on a quick second tap
      el.classList.add('mo-tap');
      clearTimeout(el.moTap);
      el.moTap = setTimeout(() => el.classList.remove('mo-tap'), 700);
    }, { passive: true });
  }

  // (2) Fallback page transition for browsers without cross-document View Transitions (older iOS Safari, Firefox):
  // the page content fades up and away for a quarter second before an ordinary same-site link opens. Links into
  // /price/ open instantly, and so does anything another script has already handled.
  function leave() {
    if ('CSSViewTransitionRule' in window || doc.querySelector('.house')) return;
    addEventListener('click', e => {
      const a = e.target.closest?.('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== location.origin) return;
      if (a.pathname === location.pathname && a.search === location.search) return;
      if (/^\/price(?:\/|$)/.test(a.pathname)) return;
      e.preventDefault();
      root.classList.add('mo-leave');
      setTimeout(() => location.assign(a.href), calm.matches ? 160 : 240);
    });
    // Coming back with the back button restores the page as it was.
    addEventListener('pageshow', () => root.classList.remove('mo-leave'));
  }
})();
