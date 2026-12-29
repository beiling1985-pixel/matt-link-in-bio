// Shared motion layer (pairs with motion.css): varied scroll reveals, media entrances, section seams, parallax, a
// desktop-only cursor spotlight, a tap ripple on touch screens and a fallback page transition. No libraries. The page
// is complete without this file: content is hidden only here and only while it is still below the screen. Reduced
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
  const CUE = 'main a.go[href*="price/"]';
  const usable = el => !el.closest(SKIP);

  if (!home && 'IntersectionObserver' in window) { reveal(); if (!calm.matches) { seams(); parallax(); } }
  if ('IntersectionObserver' in window) family();
  cursor();
  touch();
  leave();
  cue();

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

  // (4) + (6): blocks rise, cards settle and pictures open from a soft crop, a few at a time, once each.
  function reveal() {
    const kinds = new Map();
    for (const [q, kind] of [[MEDIA, 'mo-media'], [CARDS, 'mo-card'], [HEADS, 'mo-head'], [BLOCKS, '']]) {
      for (const el of all(q)) if (!kinds.has(el) && usable(el)) kinds.set(el, kind);
    }
    let side = 0;
    const nested = el => { for (let p = el.parentElement; p; p = p.parentElement) if (kinds.has(p)) return true; return false; };
    const edge = innerHeight * .95, waiting = new Set();
    let batch = [], frame = 0;
    const finish = el => {
      waiting.delete(el);
      el.classList.remove('mo-wait', 'mo-in', 'mo-media', 'mo-card', 'mo-head', 'mo-r');
      el.style.removeProperty('--mo-d');
    };
    const show = (el, delay) => {
      if (!waiting.has(el) || el.classList.contains('mo-in')) return;
      seen.unobserve(el);
      el.style.setProperty('--mo-d', delay + 'ms');
      el.classList.add('mo-in');
      setTimeout(() => finish(el), delay + 1100);
    };
    const flush = () => {
      frame = 0;
      batch.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1).forEach((el, i) => show(el, Math.min(i, 6) * 70));
      batch = [];
    };
    const seen = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) batch.push(target);
      if (batch.length && !frame) frame = requestAnimationFrame(flush);
    }, { rootMargin: '0px 0px -8% 0px' });

    for (const [el, kind] of kinds) {
      // Anything already on screen (or not laid out) is left exactly as it is.
      if (nested(el) || el.getBoundingClientRect().top < edge) continue;
      el.classList.add('mo-wait');
      if (kind) el.classList.add(kind);
      // Cards take turns coming in from the left and from the right.
      if (kind === 'mo-card' && side++ % 2) el.classList.add('mo-r');
      waiting.add(el);
      seen.observe(el);
    }
    // Keyboard users never land on something invisible, and paper gets everything at once.
    doc.addEventListener('focusin', e => { const el = e.target.closest?.('.mo-wait'); if (el) show(el, 0); });
    const release = () => { seen.disconnect(); [...waiting].forEach(finish); };
    addEventListener('beforeprint', release);
  }

  // (9) Family pages: each block names its own entrance in data-mo, so a page never repeats one move. draw (kicker
  // lines and dividers wipe on), lines (headline lines rise out of a mask one by one), up, float (rises and settles from
  // a slight turn), wipe and blind (pictures uncover like a curtain), open (dark sections open out from an inset card),
  // stagger (children arrive in turn), left and right. Same rules as reveal(): only things still below the screen ever
  // start hidden, once each, and focus or printing shows everything at once.
  function family() {
    const KINDS = ['draw', 'lines', 'up', 'float', 'wipe', 'open', 'stagger', 'blind', 'left', 'right'];
    const list = all('[data-mo]').filter(el => usable(el) && KINDS.includes(el.dataset.mo));
    if (!list.length) return;
    const edge = innerHeight * .95, waiting = new Set();
    const finish = el => {
      waiting.delete(el);
      el.classList.remove('mo-wait', 'mo-in', 'mo-' + el.dataset.mo);
      el.style.removeProperty('--mo-d');
    };
    const show = (el, delay) => {
      if (!waiting.has(el) || el.classList.contains('mo-in')) return;
      seen.unobserve(el);
      el.style.setProperty('--mo-d', delay + 'ms');
      el.classList.add('mo-in');
      setTimeout(() => finish(el), delay + (el.moLong || 0) + 1300);
    };
    let batch = [], frame = 0;
    const flush = () => {
      frame = 0;
      batch.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1).forEach((el, i) => show(el, Math.min(i, 5) * 90));
      batch = [];
    };
    const seen = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) batch.push(target);
      if (batch.length && !frame) frame = requestAnimationFrame(flush);
    }, { rootMargin: '0px 0px -10% 0px' });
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
      if (el.getBoundingClientRect().top < edge) continue;
      const kind = el.dataset.mo;
      if (kind === 'lines') split(el);
      if (kind === 'stagger') { [...el.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 8))); el.moLong = Math.min(el.children.length, 9) * 80; }
      el.classList.add('mo-wait', 'mo-' + kind);
      waiting.add(el);
      seen.observe(el);
    }
    doc.addEventListener('focusin', e => { const el = e.target.closest?.('.mo-wait[data-mo]'); if (el) show(el, 0); });
    addEventListener('beforeprint', () => { seen.disconnect(); [...waiting].forEach(finish); });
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
  function touch() {
    doc.addEventListener('touchstart', () => {}, { passive: true });
    doc.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || calm.matches) return;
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
