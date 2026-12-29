// Shared motion layer (pairs with motion.css): staggered scroll reveals, media entrances, section seams, light
// parallax and a desktop-only cursor spotlight. No libraries. The page is complete without this file: content is
// hidden only here, only while it is still below the screen, and only when the visitor welcomes motion.
// The home page keeps its own GSAP choreography in home-motion.js, so it only gets the cursor layer from here.
(() => {
  'use strict';
  if (!window.matchMedia) return;
  const doc = document, all = q => [...doc.querySelectorAll(q)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const home = Boolean(doc.querySelector('.h-walk'));

  const SKIP = 'header, footer, dialog, [popover], .bar, .house, .hand, .windows, [data-in], .no-motion';
  const SECTIONS = '.board > .sec, .cty-sec, .kinds, .ask';
  const BLOCKS = '.sec > h2, .sec .doc > *, .sec > table, .sec > div > table, .cty-sec h2, .cty-say, .cty-wide, .kinds > h2, .kinds > table, .kinds .go, .faq details, .ask h2, .ask ol > li, .ask .ways, .d-strip, .feet';
  const CARDS = '.rows a, .cty-sheet, .cty-big, .d-three > *';
  const MEDIA = '.ask > img, figure img, .board img, .sec img';
  const PARALLAX = '[data-parallax], .ask > img';
  const GLOW = '.go, .press, .ba-btn, .choice, .tap, .rows a, .a-pick, .quote-options a, .h-path, .h-for a';
  const PULL = '.go, .ba-btn';
  const usable = el => !el.closest(SKIP);

  if (!home && 'IntersectionObserver' in window && !calm.matches) { reveal(); seams(); parallax(); }
  cursor();

  // (4) + (6): blocks rise, cards settle and pictures open from a soft crop, a few at a time, once each.
  function reveal() {
    const kinds = new Map();
    for (const [q, kind] of [[MEDIA, 'mo-media'], [CARDS, 'mo-card'], [BLOCKS, '']]) {
      for (const el of all(q)) if (!kinds.has(el) && usable(el)) kinds.set(el, kind);
    }
    const nested = el => { for (let p = el.parentElement; p; p = p.parentElement) if (kinds.has(p)) return true; return false; };
    const edge = innerHeight * .95, waiting = new Set();
    let batch = [], frame = 0;
    const finish = el => {
      waiting.delete(el);
      el.classList.remove('mo-wait', 'mo-in', 'mo-media', 'mo-card');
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
      waiting.add(el);
      seen.observe(el);
    }
    // Keyboard users never land on something invisible, and paper or reduced motion gets everything at once.
    doc.addEventListener('focusin', e => { const el = e.target.closest?.('.mo-wait'); if (el) show(el, 0); });
    const release = () => { seen.disconnect(); [...waiting].forEach(finish); };
    addEventListener('beforeprint', release);
    calm.addEventListener?.('change', () => calm.matches && release());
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
      const h = innerHeight, reach = innerWidth < 960 ? 8 : 18;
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
})();
