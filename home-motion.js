// Home page motion: GSAP, ScrollTrigger and Lenis. Tuned for phones first (390 and 430 wide), where most visitors are.
// The page is complete without this file, and nothing is hidden in the markup or the resting CSS, so a blocked script,
// printing or a crawler always gets readable content. Only things still below the screen ever start hidden, and every
// effect moves transform, opacity or clip-path, so nothing reflows and nothing shifts the layout.
// Reduced motion gets a lite version: the same blocks simply fade in, with no movement.
(() => {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];
  const { gsap, ScrollTrigger, Lenis } = window;
  const CALM = '(prefers-reduced-motion: reduce)';
  // Blocks that simply rise. Everything with its own entrance below is listed in ENTRANCES instead.
  const RISE = '.h-more, .h-end p, .h-eg, .h-cost .small, .h-body ol li, .h-body .who, .h-first, .h-plain li, .client-notes figure, .h-states p, .h-else, .faq details';
  const HEADS = '.h-why h2, .h-cred h2, .h-open h2, .h-how h2, .h-cost h2, .h-ways h2, .h-letter h2, .h-expect h2, .h-ask h2, .h-close h2, .h-states h2, .h-next h2';
  const ENTRANCES = '.h-why-list li, .h-down, .h-cred li, .h-path, .h-steps li, .h-end .go, .h-eg strong, .h-cost .go, .h-cost-table, .h-ways .pair tr, .h-sheet, .h-sheet figure, .ways a, .h-expect li, .h-tell, .h-close-list li, .h-close-acts a, .h-ten li, .rows a, .h-next .go';
  // Dark chapters open out to the full width as they arrive and fold back into a card as they leave.
  const CURTAINS = '.h-walk, .h-states';
  // Never animated here: the header, the Call/Text/My price bar, dialogs and the menu.
  const SKIP = 'header, .bar, dialog, [popover]';

  if (!gsap || !ScrollTrigger) return plain();
  gsap.registerPlugin(ScrollTrigger);

  // Line breaks and the length of the walk both depend on the web fonts, but never wait long for them.
  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise(done => setTimeout(done, 1200))]) : Promise.resolve();
  fonts.then(start);

  function start() {
    const mm = gsap.matchMedia();
    mm.add({
      moves: '(prefers-reduced-motion: no-preference)',
      wide: '(min-width: 960px) and (min-height: 540px) and (prefers-reduced-motion: no-preference)',
      calm: CALM
    }, ctx => {
      const { moves, wide } = ctx.conditions;
      if (!moves) return lite();
      // Keep native scrolling on narrow screens, including the swipeable cards. No Lenis and no pinning there.
      const undo = wide ? [smooth(), walk()] : [swipe(), stack()];
      undo.push(curtains(wide), reveal(wide));
      drift(wide);
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      return () => undo.reverse().forEach(fn => fn?.());
    });

    // Paper gets the resting page, with everything visible.
    addEventListener('beforeprint', () => mm.revert());
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    let wait; // Opening an answer moves everything under it.
    for (const d of all('details')) d.addEventListener('toggle', () => { clearTimeout(wait); wait = setTimeout(() => ScrollTrigger.refresh(), 60); });
    // Pinning adds height, so a link straight to a section needs to land again.
    const jump = /^#[\w-]+$/.test(location.hash) && $(location.hash);
    if (jump) requestAnimationFrame(() => jump.scrollIntoView());
  }

  // Lenis eases the wheel and drives ScrollTrigger from GSAP's own clock, so nothing runs a frame apart.
  function smooth() {
    if (!Lenis) return;
    const lenis = new Lenis({ lerp: .115, prevent: el => Boolean(el.closest?.('dialog, [popover]')) });
    const tick = time => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const jump = e => {
      const link = e.target.closest?.('a[href^="#"]:not(.skip)');
      const to = link && link.hash.length > 1 && document.getElementById(link.hash.slice(1));
      if (!to || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      history.pushState(null, '', link.hash);
      lenis.scrollTo(Math.max(0, to.getBoundingClientRect().top + scrollY - 20));
      if (!to.hasAttribute('tabindex')) to.tabIndex = -1;
      to.focus({ preventScroll: true });
    };
    document.addEventListener('click', jump);

    // The page holds still behind the contact panel and the phone menu.
    const menu = $('#menu'), nav = $('#primary'), root = document.documentElement;
    const hold = () => { root.classList.contains('ba-open') || nav?.classList.contains('f-open') || (menu?.matches(':popover-open')) ? lenis.stop() : lenis.start(); };
    const watch = new MutationObserver(hold);
    watch.observe(root, { attributes: true, attributeFilter: ['class'] });
    if (nav) watch.observe(nav, { attributes: true, attributeFilter: ['class'] });
    menu?.addEventListener('toggle', hold);

    return () => {
      document.removeEventListener('click', jump);
      menu?.removeEventListener('toggle', hold);
      watch.disconnect();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }

  // The desktop showcase: scrolling down walks sideways past four kinds of coverage and three steps.
  function walk() {
    const section = $('.h-walk'), stage = $('.h-stage', section), track = $('.h-track', section);
    const stops = all('[data-stop]', track), count = $('.h-count b', section), name = $('.h-name', section), rail = $('.h-rail i', section);
    const passed = section.getBoundingClientRect().bottom < 0, after = section.nextElementSibling, was = after.getBoundingClientRect().top;
    section.classList.add('is-walking');
    const distance = () => Math.max(0, track.scrollWidth - stage.clientWidth);
    let now = -1;
    const tell = () => {
      const middle = stage.clientWidth * .55;
      let at = 0;
      stops.forEach((el, i) => { if (el.getBoundingClientRect().left < middle) at = i; });
      if (at === now) return;
      now = at;
      count.textContent = at + 1;
      name.textContent = stops[at].dataset.stop;
    };
    const across = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: stage, start: 'top top', end: () => '+=' + distance(),
        pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 1,
        onUpdate: tell, onRefresh: tell
      }
    });
    across.eventCallback('onUpdate', tell);
    gsap.to(rail, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: stage, start: 'top top', end: () => '+=' + distance(), scrub: 1, invalidateOnRefresh: true } });

    // Each picture slides inside its frame, the words follow it in from the right and each step turns on one more window.
    const along = (trigger, start, end) => ({ trigger, containerAnimation: across, start, end });
    for (const art of all('.a-art', track)) gsap.fromTo(art, { scale: 1.14, xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { ...along(art.parentNode, 'left right', 'right left'), scrub: true } });
    for (const words of all('.h-words', track)) gsap.from(words.children, { x: 90, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { ...along(words, 'left 88%'), once: true } });
    const added = lights(all('.h-wall[data-before]', track), wall => ({ ...along(wall, 'left 58%') }));

    // Tabbing to a link that is off to the side walks the page there.
    const follow = e => {
      const box = e.target.getBoundingClientRect(), pin = across.scrollTrigger;
      if (box.left >= 0 && box.right <= innerWidth && pin.isActive) return;
      const x = box.left - Number(gsap.getProperty(track, 'x')) - innerWidth * .18;
      scrollTo(0, pin.start + gsap.utils.clamp(0, distance(), x));
    };
    track.addEventListener('focusin', follow);

    // If the page was already scrolled past this point, keep the reader where they were.
    if (passed) requestAnimationFrame(() => scrollBy(0, after.getBoundingClientRect().top - was));

    return () => {
      track.removeEventListener('focusin', follow);
      added.forEach(el => el.remove());
      section.classList.remove('is-walking');
    };
  }

  // Each step's picture starts with fewer windows lit and turns the next one on as it arrives.
  function lights(walls, where) {
    const added = [];
    for (const wall of walls) {
      const dim = document.createElement('img');
      dim.src = wall.dataset.before; dim.alt = ''; dim.className = 'h-dim';
      wall.append(dim); added.push(dim);
      gsap.to(dim, { opacity: 0, duration: 1, ease: 'power1.inOut', scrollTrigger: { ...where(wall), toggleActions: 'play none none reverse' } });
    }
    return added;
  }

  // Phones: the four kinds of coverage are a native swipe carousel. A gauge under it shows which card is in front and
  // how far along you are, the front card sits forward while the others ease back, and each picture drifts as it passes.
  function swipe() {
    const row = $('.h-cards'), cards = row ? all('.h-path', row) : [], gauge = $('.h-swipe');
    if (!cards.length || !gauge) return;
    const num = $('b', gauge), label = $('.h-swipe-name', gauge), fill = $('i', gauge);
    const plates = cards.map(c => $('.h-plate', c)), arts = cards.map(c => $('.a-art', c));
    let frame = 0, front = -1;
    const draw = () => {
      frame = 0;
      const max = row.scrollWidth - row.clientWidth, left = row.scrollLeft, start = row.getBoundingClientRect().left;
      const pad = parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0, step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : row.clientWidth;
      fill.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, left / max)) : 1).toFixed(4) + ')';
      let best = 0, near = Infinity;
      cards.forEach((card, i) => {
        const off = (card.getBoundingClientRect().left - start - pad) / step, d = Math.min(1, Math.abs(off));
        if (Math.abs(off) < near) { near = Math.abs(off); best = i; }
        if (plates[i]) plates[i].style.transform = 'scale(' + (1 - d * .07).toFixed(4) + ')';
        if (arts[i]) arts[i].style.transform = 'translate3d(' + (Math.max(-1, Math.min(1, off)) * -9).toFixed(2) + '%,0,0) scale(1.2)';
      });
      if (left >= max - 2) best = cards.length - 1;
      if (best !== front) {
        front = best;
        num.textContent = best + 1;
        label.textContent = cards[best].dataset.stop;
        cards.forEach((c, i) => c.classList.toggle('is-front', i === best));
      }
      if (left > 8) gauge.classList.add('is-used');
    };
    const tick = () => { if (!frame) frame = requestAnimationFrame(draw); };
    row.addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', tick, { passive: true });
    row.classList.add('is-swiping');
    draw();

    // The cards fly in from the right edge, tilted, and settle into place, so the row reads as something to swipe.
    let entrance;
    if (below(row)) {
      entrance = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 82%', once: true } })
        .from(cards, { x: () => innerWidth * .7, rotation: 5, opacity: 0, duration: 1.25, stagger: .12, ease: 'expo.out', clearProps: 'transform,opacity' })
        .from(gauge, { opacity: 0, y: 14, duration: .7, ease: 'power3.out', clearProps: 'transform,opacity' }, .35);
    }
    return () => {
      entrance?.scrollTrigger?.kill(); entrance?.kill();
      row.removeEventListener('scroll', tick); removeEventListener('resize', tick); cancelAnimationFrame(frame);
      row.classList.remove('is-swiping'); gauge.classList.remove('is-used'); cards.forEach(c => c.classList.remove('is-front'));
      [...plates, ...arts].forEach(el => el && (el.style.transform = ''));
      fill.style.transform = ''; num.textContent = 1; label.textContent = cards[0].dataset.stop;
    };
  }

  // Phones: the three steps stack like cards. Each one sticks near the top while the next slides up over it,
  // and the one underneath eases back and dims. Native scrolling throughout; nothing is pinned or hijacked.
  function stack() {
    const list = $('.h-steps'), steps = all('li', list);
    if (!list || steps.length < 2 || innerHeight < 600) return;
    list.classList.add('is-stacked');
    const tweens = steps.slice(0, -1).map((li, i) => gsap.fromTo(li, { scale: 1, opacity: 1 }, {
      scale: .9, opacity: .4, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: steps[i + 1], start: 'top bottom', end: () => 'top ' + (parseFloat(getComputedStyle(steps[i + 1]).top) || 0) + 'px', scrub: true, invalidateOnRefresh: true }
    }));
    const added = lights(all('.h-wall[data-before]', list), wall => ({ trigger: wall, start: 'top 45%' }));
    return () => {
      tweens.forEach(t => { t.scrollTrigger?.kill(); t.kill(); });
      gsap.set(steps, { clearProps: 'transform,opacity' });
      added.forEach(el => el.remove());
      list.classList.remove('is-stacked');
    };
  }

  // Section transitions: the dark chapters open from an inset, rounded card to the full width as they come up,
  // then fold back into a card as they leave. Only a solid backdrop layer moves, so the text never jumps.
  function curtains(wide) {
    const made = [];
    for (const section of all(CURTAINS)) {
      const back = document.createElement('div');
      back.className = 'h-backdrop';
      back.setAttribute('aria-hidden', 'true');
      section.prepend(back);
      section.classList.add('has-backdrop');
      made.push([section, back]);
      // On phones the inset stays inside the page margin, so light text never sits on the paper behind.
      const inset = wide ? .92 : Math.max(.9, 1 - 2 * 14 / innerWidth), r = wide ? 44 : 26;
      gsap.fromTo(back, { scaleX: inset, borderTopLeftRadius: r, borderTopRightRadius: r }, { scaleX: 1, borderTopLeftRadius: 0, borderTopRightRadius: 0, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 30%', scrub: .5 } });
      gsap.fromTo(back, { scaleX: 1, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }, { scaleX: inset, borderBottomLeftRadius: r, borderBottomRightRadius: r, ease: 'none', immediateRender: false, scrollTrigger: { trigger: section, start: 'bottom 70%', end: 'bottom top', scrub: .5 } });
    }
    return () => made.forEach(([section, back]) => { back.remove(); section.classList.remove('has-backdrop'); });
  }

  // Anything still below the screen, and not inside the desktop walk, may start hidden.
  function below(el, wide) {
    return el.getBoundingClientRect().top > innerHeight * .92 && !(wide && el.closest('.h-track')) && !el.closest(SKIP);
  }

  // Headlines rise word by word out of a mask, each word tipping up into place. Blocks follow, and each section has its
  // own entrance: rows slide in from alternating sides, cards float up and settle, pictures wipe open, buttons pop.
  function reveal(wide) {
    const mended = [], shown = [];
    // clearProps leaves alone anything a scrubbed layer in drift() also moves, so it never jumps when an entrance ends.
    const once = (el, from, extra = {}) => {
      if (!el || !below(el, wide)) return;
      shown.push([el, gsap.from(el, { duration: 1.1, ease: 'expo.out', ...from, clearProps: 'transform,opacity,clipPath', scrollTrigger: { trigger: el, start: 'top 88%', once: true }, ...extra })]);
    };

    for (const head of all(HEADS).filter(el => below(el, wide))) {
      const words = head.textContent.trim().split(/\s+/), kept = [...head.childNodes];
      head.replaceChildren(...words.flatMap(w => {
        const clip = document.createElement('span'), rise = document.createElement('span');
        clip.className = 'h-wd'; rise.textContent = w; clip.append(rise);
        return [clip, ' '];
      }));
      const mend = () => head.replaceChildren(...kept);
      mended.push(mend);
      shown.push([head, gsap.from(all('.h-wd > span', head), { yPercent: 118, rotation: 7, duration: 1.15, stagger: .055, ease: 'power4.out', transformOrigin: '0% 100%', onComplete: mend, scrollTrigger: { trigger: head, start: 'top 88%', once: true } })]);
    }

    // Persuasive lists arrive one point at a time, and the last point hands the eye to the next step: the problem leads
    // into "See what it costs", and the closing reasons lead into the price button. Each plays once.
    const sequence = (list, points, next) => {
      if (!list || !points.length || !below(list, wide)) return;
      const tl = gsap.timeline({ scrollTrigger: { trigger: list, start: 'top 80%', once: true } })
        .from(points, { x: -36, opacity: 0, duration: .95, stagger: .24, ease: 'expo.out', clearProps: 'transform,opacity' });
      if (next.length) tl.from(next, { y: 22, opacity: 0, duration: .85, stagger: .1, ease: 'power3.out', clearProps: 'transform,opacity' }, '-=.4');
      for (const el of [...points, ...next]) shown.push([el, tl]);
    };
    sequence($('.h-why-list'), all('.h-why-list li'), all('.h-down'));
    sequence($('.h-close-list'), all('.h-close-list li'), all('.h-close-acts a'));
    // Credentials: ledger rows wipe in from alternating sides.
    all('.h-cred li').forEach((li, i) => once(li, { x: (i % 2 ? 1 : -1) * Math.min(120, innerWidth * .28), opacity: 0, clipPath: i % 2 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', duration: 1.2, delay: (i % 2) * .08 }));
    // Steps: each picture opens from the bottom like a blind and its words follow.
    if (!wide) for (const li of all('.h-steps li')) {
      const wall = $('.h-wall', li);
      if (!below(li, wide)) continue;
      shown.push([li, gsap.timeline({ scrollTrigger: { trigger: li, start: 'top 86%', once: true } })
        .from(wall, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', clearProps: 'clipPath' })
        .from(all('b, p', li), { y: 40, opacity: 0, duration: .9, stagger: .1, ease: 'power3.out', clearProps: 'transform,opacity' }, .45)]);
    }
    once($('.h-end .go'), { scale: .7, opacity: 0, duration: 1.1, ease: 'back.out(1.7)' });
    // Prices: the big number wipes on from the left, the table rises from a mask, the button pops.
    once($('.h-eg strong'), { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.4, ease: 'expo.inOut' }, { clearProps: 'clipPath' });
    once($('.h-cost .go'), { scale: .75, opacity: 0, ease: 'back.out(1.6)' });
    once($('.h-cost-table'), { clipPath: 'inset(0% 0% 100% 0%)', y: 60, duration: 1.4, ease: 'expo.inOut' });
    all('.h-ways .pair tr').forEach((tr, i) => once(tr, { x: (i % 2 ? 1 : -1) * Math.min(90, innerWidth * .22), opacity: 0, delay: .04 * (i % 3) }));
    // The letter floats up on a slight angle and settles; Matt's photo drops onto it like a print.
    once($('.h-sheet'), { y: 140, rotation: 3.5, scale: .93, opacity: 0, duration: 1.6 });
    once($('.h-sheet figure'), { rotation: -14, scale: 1.25, opacity: 0, duration: 1.3, delay: .25, ease: 'back.out(1.4)' }, { clearProps: 'opacity', scrollTrigger: { trigger: '.h-sheet', start: 'top 80%', once: true } });
    all('.ways a').forEach((a, i) => once(a, { y: 30, scale: .9, opacity: 0, duration: .9, delay: i * .09, ease: 'back.out(1.5)' }));
    // What to expect: lines slide in from alternating sides; the feedback note slides in from the right.
    all('.h-expect li').forEach((li, i) => once(li, { x: (i % 2 ? 1 : -1) * Math.min(110, innerWidth * .26), opacity: 0, clipPath: i % 2 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', duration: 1.2 }));
    once($('.h-tell'), { x: Math.min(140, innerWidth * .3), opacity: 0, duration: 1.3 });
    // States float up a few at a time with a slight alternating turn.
    all('.h-ten li').forEach((li, i) => once(li, { y: 60, rotation: i % 2 ? -4 : 4, opacity: 0, duration: 1.1, delay: (i % 2) * .07 }));
    // Where to go next: cards float up with a turn and come to rest.
    all('.rows a').forEach((a, i) => once(a, { y: 90, rotation: i % 2 ? -2.5 : 2.5, opacity: 0, duration: 1.3, delay: (i % 2) * .06 }));
    once($('.h-next .go'), { scale: .75, opacity: 0, ease: 'back.out(1.6)' });

    const blocks = all(RISE).filter(el => below(el, wide) && !el.matches(ENTRANCES));
    gsap.set(blocks, { opacity: 0, y: 44 });
    const showBatch = batch => gsap.to(batch, { opacity: 1, y: 0, duration: 1, stagger: .08, ease: 'expo.out', overwrite: true, clearProps: 'opacity,transform' });
    ScrollTrigger.batch(blocks, { start: 'top 90%', once: true, interval: .08, onEnter: showBatch, onEnterBack: showBatch });

    // Keyboard users never land on something still waiting to come in.
    const focus = e => {
      for (const [el, t] of shown) if (el.contains(e.target) && t.progress() < 1) t.progress(1);
      if (blocks.some(el => el.contains(e.target))) gsap.set(blocks.filter(el => el.contains(e.target)), { clearProps: 'opacity,transform' });
    };
    document.addEventListener('focusin', focus);
    return () => { document.removeEventListener('focusin', focus); mended.forEach(fn => fn()); };
  }

  // Depth tied to the scroll itself. Phones get a stronger, still gentle, amount so it can actually be seen.
  function drift(wide) {
    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    if (!$('.reading-progress')) document.body.append(bar);
    gsap.fromTo('.reading-progress', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
    // The hero slideshow sinks a little slower than the page; on phones the headline lifts away a little faster.
    if ($('.f-hero')) {
      gsap.fromTo('.f-stills', { yPercent: 0 }, { yPercent: wide ? 8 : 6, ease: 'none', scrollTrigger: { trigger: '.f-hero', start: 'top top', end: 'bottom top', scrub: true } });
      if (!wide) gsap.to('.f-hero-content', { y: -46, opacity: .35, ease: 'none', scrollTrigger: { trigger: '.f-hero-content', start: 'top 12%', end: 'bottom top', scrub: true } });
    }
    gsap.fromTo('.h-sheet figure', { y: wide ? 46 : 30 }, { y: wide ? -26 : -30, ease: 'none', scrollTrigger: { trigger: '.h-sheet', start: 'top bottom', end: 'bottom top', scrub: true } });
    // Step pictures drift inside their frames on phones.
    if (!wide) for (const img of all('.h-wall img')) gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, scale: 1.14, ease: 'none', scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    // The big price number and the map get their own slower layer.
    gsap.fromTo('.h-eg strong', { y: 24 }, { y: -24, ease: 'none', scrollTrigger: { trigger: '.h-eg', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.h-map svg', { y: wide ? 50 : 36, rotation: -3 }, { y: wide ? -40 : -24, rotation: 0, ease: 'none', scrollTrigger: { trigger: '.h-map', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.h-ohio', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.h-map', start: 'top 85%', end: 'top 25%', scrub: 1 } });
  }

  // Reduced motion: no movement and no smooth scrolling, but sections below the screen still fade in gently.
  function lite() {
    const fades = outer().filter(el => below(el, false));
    gsap.set(fades, { opacity: 0 });
    const showBatch = batch => gsap.to(batch, { opacity: 1, duration: .6, stagger: .05, ease: 'power1.out', overwrite: true, clearProps: 'opacity' });
    ScrollTrigger.batch(fades, { start: 'top 92%', once: true, interval: .1, onEnter: showBatch, onEnterBack: showBatch });
    const focus = e => { const hit = fades.filter(el => el.contains(e.target)); if (hit.length) gsap.set(hit, { clearProps: 'opacity' }); };
    document.addEventListener('focusin', focus);
    ScrollTrigger.refresh();
    return () => { document.removeEventListener('focusin', focus); gsap.set(fades, { clearProps: 'opacity' }); };
  }

  // No GSAP: the same blocks fade in with an observer, or simply stay put.
  function plain() {
    if (!('IntersectionObserver' in window) || !window.matchMedia) return;
    const calm = matchMedia(CALM).matches;
    const seen = new IntersectionObserver(entries => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (isIntersecting) { seen.unobserve(target); target.classList.add('glide-in'); }
        else if (boundingClientRect.top > 0) target.classList.add('glide-wait');
        else seen.unobserve(target);
      }
    }, { rootMargin: '0px 0px -7% 0px' });
    if (!calm) outer().forEach(el => seen.observe(el));
  }

  // Every block with an entrance, leaving out any that sit inside another, so nothing fades twice.
  function outer() {
    const list = all(RISE + ', ' + ENTRANCES + ', ' + HEADS);
    return list.filter(el => !list.some(p => p !== el && p.contains(el)));
  }
})();
