// Home page motion: GSAP, ScrollTrigger and Lenis. Tuned for phones first (390 and 430 wide), where most visitors are.
// The page is complete without this file, and nothing is hidden in the markup or the resting CSS, so a blocked script,
// printing or a crawler always gets readable content. Only things still below the screen ever start hidden, and every
// effect moves transform, opacity or clip-path, so nothing reflows and nothing shifts the layout.
// Reduced motion gets a lite version: the same blocks simply fade in, with no movement.
// Every entrance works in both directions: it plays as its block arrives and quietly rewinds once the block has left
// the screen completely (above or below), so it plays again whenever it is scrolled back to, going down or up.
// Scrubbed layers (curtain, timeline line, parallax, wash, progress) follow the scroll itself, so they reverse too.
(() => {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];
  const { gsap, ScrollTrigger, Lenis } = window;
  const CALM = '(prefers-reduced-motion: reduce)';
  // Blocks that simply rise. Everything with its own entrance below is listed in ENTRANCES instead.
  const RISE = '.h-more, .h-end p, .h-eg, .h-cost .small, .h-body ol li, .h-body .who, .h-first, .h-plain li, .client-notes figure, .h-states p, .h-else, .faq details';
  const HEADS = '.h-why h2, .h-cred h2, .h-open h2, .h-how h2, .h-cost h2, .h-ways h2, .h-letter h2, .h-expect h2, .h-ask h2, .h-close h2, .h-states h2, .h-next h2';
  // The steps (.h-steps) are a timeline drawn by motion.js on phones and walked sideways on desktop, so they are not here.
  const ENTRANCES = '.h-why-list li, .h-down, .h-cred li, .h-path, .h-end .go, .h-eg strong, .h-cost .go, .h-cost-table, .h-ways .pair tr, .h-sheet, .h-sheet figure, .ways a, .h-expect li, .h-tell, .h-close-list li, .h-close-acts a, .h-ten li, .rows a, .h-next .go';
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
      const undo = wide ? [smooth(), walk()] : [swipe(), windows()];
      undo.push(wash(), curtains(wide), reveal(wide));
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
    // Entrances on the wall play as each piece arrives and rewind once it is off the stage, in either direction.
    // Anything already on the stage when the walk begins simply stays put.
    const again = (trigger, tween, start) => {
      if (trigger.getBoundingClientRect().left < stage.clientWidth * .88) return tween.progress(1);
      tween.pause();
      ScrollTrigger.create({ ...along(trigger, start, 'right 8%'), onEnter: () => tween.play(), onEnterBack: () => tween.play() });
      ScrollTrigger.create({ ...along(trigger, 'left right', 'right left'), onLeave: () => tween.pause(0), onLeaveBack: () => tween.pause(0) });
    };
    for (const words of all('.h-words', track)) again(words, gsap.from(words.children, { x: 90, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out' }), 'left 88%');
    const added = lights(all('.h-wall[data-before]', track), wall => ({ ...along(wall, 'left 58%') }));
    // How it works on the wall: a brass line runs along the rail through the three steps as you walk past them, and each
    // number pops onto it as the line arrives.
    const list = $('.h-steps', track), hline = document.createElement('span');
    hline.className = 'h-hline';
    hline.setAttribute('aria-hidden', 'true');
    list.append(hline);
    gsap.fromTo(hline, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { ...along(list, 'left 72%', 'right 72%'), scrub: true } });
    for (const node of all('.h-node', list)) again(node, gsap.from(node, { scale: .3, opacity: 0, duration: .9, ease: 'back.out(2.2)' }), 'left 74%');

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
      hline.remove();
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

    // Entrance: each picture opens out of a rounded inset frame while its words brighten, one card after another, and
    // the gauge rises in under them. Nothing slides sideways, so the row never grows wider than its cards (which
    // would make iOS re-snap mid-swipe), and every start state is already partly visible, so the dark section is
    // never an empty box, even when someone scrolls past fast. It replays whenever the row is scrolled back to.
    const words = cards.map(c => $('.h-words', c)).filter(Boolean), framed = plates.filter(Boolean);
    gsap.set(framed, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
    const entrance = arm(row, gsap.timeline()
      .from(framed, { clipPath: 'inset(9% 7% 9% 7% round 22px)', duration: 1, stagger: .09, ease: 'expo.out', clearProps: 'clipPath' })
      .from(words, { opacity: .2, y: 12, duration: .8, stagger: .09, ease: 'power3.out', clearProps: 'opacity,transform' }, .12)
      .from(gauge, { opacity: 0, y: 10, duration: .6, ease: 'power3.out', clearProps: 'opacity,transform' }, .3), { start: 'top 94%' });
    return () => {
      entrance?.kill();
      row.removeEventListener('scroll', tick); removeEventListener('resize', tick); cancelAnimationFrame(frame);
      row.classList.remove('is-swiping'); gauge.classList.remove('is-used'); cards.forEach(c => c.classList.remove('is-front'));
      [...plates, ...arts].forEach(el => el && (el.style.transform = ''));
      fill.style.transform = ''; num.textContent = 1; label.textContent = cards[0].dataset.stop;
    };
  }

  // Phones: How it works is a timeline that motion.js draws as you scroll (a brass line runs down the rail, each number
  // lights and each step slides in from alternating sides). Here each step's picture also turns on one more window as
  // the line reaches it. Native scrolling throughout; nothing is pinned or hijacked.
  function windows() {
    const list = $('.h-steps');
    if (!list) return;
    const added = lights(all('.h-wall[data-before]', list), wall => ({ trigger: wall, start: 'top 55%' }));
    return () => added.forEach(el => el.remove());
  }

  // Section transitions, a stacked curtain: each dark chapter rises over the section before it as a rounded sheet,
  // squares off as it reaches the top and rounds again as it leaves. Scrubbed, so it reverses scrolling back up.
  // Desktop: a solid backdrop layer widens to the full screen (clip-path and transform), so the text never jumps.
  // Phones: the section keeps its own solid colour at all times, so it can never show up as a blank or half-painted
  // box, and only four small corner caps (painted in the neighbouring section's colour) shrink and grow. Clipping a
  // layer the height of the whole section made iOS Safari repaint ~3000px on every frame and drop tiles.
  function curtains(wide) {
    const made = [];
    if (!wide) return corners();
    for (const section of all(CURTAINS)) {
      const back = document.createElement('div');
      back.className = 'h-backdrop';
      back.setAttribute('aria-hidden', 'true');
      section.prepend(back);
      section.classList.add('has-backdrop');
      made.push([section, back]);
      // On phones the inset stays inside the page margin, so light text never sits on the paper behind.
      const side = wide ? 4 : Math.min(4, 1400 / innerWidth), r = wide ? 44 : 28;
      gsap.fromTo(back, { y: wide ? 90 : 56, clipPath: `inset(0% ${side}% 0% ${side}% round ${r}px ${r}px 0px 0px)` }, { y: 0, clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)', ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 25%', scrub: .6 } });
      gsap.fromTo(back, { clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)' }, { clipPath: `inset(0% ${side}% 0% ${side}% round 0px 0px ${r}px ${r}px)`, ease: 'none', immediateRender: false, scrollTrigger: { trigger: section, start: 'bottom 70%', end: 'bottom top', scrub: .6 } });
    }
    return () => made.forEach(([section, back]) => { back.remove(); section.classList.remove('has-backdrop'); });
  }

  function corners() {
    const made = [];
    const paint = el => {
      if (!el) return '';
      if (el.classList?.contains('has-wash')) return '#f2e1c3';   // the closing block has warmed to champagne by then
      const c = getComputedStyle(el).backgroundColor;
      return c && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(c) ? c : el === document.body ? '' : paint(document.body);
    };
    for (const section of all(CURTAINS)) {
      const caps = ['tl', 'tr', 'bl', 'br'].map(at => {
        const cap = document.createElement('span');
        cap.className = 'h-cap h-cap-' + at;
        cap.setAttribute('aria-hidden', 'true');
        cap.style.color = paint(at[0] === 't' ? section.previousElementSibling : section.nextElementSibling);
        section.append(cap);
        return cap;
      });
      section.classList.add('has-caps');
      made.push([section, caps]);
      gsap.fromTo(caps.slice(0, 2), { scale: 1 }, { scale: 0, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 35%', scrub: .4 } });
      gsap.fromTo(caps.slice(2), { scale: 0 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'bottom 65%', end: 'bottom top', scrub: .4 } });
    }
    return () => made.forEach(([section, caps]) => { caps.forEach(c => c.remove()); section.classList.remove('has-caps'); });
  }

  // Background colour morph: as the closing price block comes up, a warm champagne wash fades in behind it, so the
  // page itself warms toward the last call to action. Opacity only, on a layer behind the words.
  function wash() {
    const section = $('.h-close');
    if (!section) return;
    const layer = document.createElement('div');
    layer.className = 'h-wash';
    layer.setAttribute('aria-hidden', 'true');
    section.prepend(layer);
    section.classList.add('has-wash');
    gsap.fromTo(layer, { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top 85%', end: 'top 30%', scrub: .6 } });
    return () => { layer.remove(); section.classList.remove('has-wash'); };
  }

  // Anything still below the screen, and not inside the desktop walk, may start hidden.
  function below(el, wide) {
    return el.getBoundingClientRect().top > innerHeight * .92 && !(wide && el.closest('.h-track')) && !el.closest(SKIP);
  }

  // Every entrance runs through here. The timeline waits, paused; it plays as its block arrives (scrolling down, or
  // coming back down into view from above) and rewinds to its start only once the block has left the screen
  // completely, so the hidden state is only ever applied where nobody can see it and nothing on screen is re-hidden.
  // A block already on screen at the start is shown as it is. Everything is killed with the matchMedia context.
  const armed = [];
  function arm(el, tl, { wide = false, trigger = el, start = 'top 88%' } = {}) {
    if (!el || !tl || el.closest(SKIP) || (wide && el.closest('.h-track'))) { tl?.progress?.(1); return tl; }
    tl.pause();
    if (!below(el, wide)) tl.progress(1);
    // From the start it restarts with its own delay, so staggered rows keep their rhythm on every replay.
    const play = () => (tl.progress() === 0 && tl.restart ? tl.restart(true) : tl.play()), rewind = () => tl.pause(0);
    ScrollTrigger.create({ trigger, start, end: 'bottom 6%', onEnter: play, onEnterBack: play });
    ScrollTrigger.create({ trigger, start: 'top bottom', end: 'bottom top', onLeave: rewind, onLeaveBack: rewind });
    armed.push([el, tl]);
    return tl;
  }

  // Headlines rise word by word out of a mask, each word tipping up into place. Blocks follow, and each section has its
  // own entrance: rows slide in from alternating sides, cards float up and settle, pictures wipe open, buttons pop.
  function reveal(wide) {
    const mended = [], at = { wide };
    // A clip only glides between two shapes of the same kind, never to "none", so anything that opens from a clip is
    // first given an explicit full inset to land on. clearProps removes it again once the entrance is over.
    const landing = (els, from) => { if (from.clipPath) gsap.set(els, { clipPath: /^circle/.test(from.clipPath) ? 'circle(75% at 50% 45%)' : 'inset(0% 0% 0% 0%)' }); };
    // clearProps leaves alone anything a scrubbed layer in drift() also moves, so it never jumps when an entrance ends.
    const once = (el, from, extra = {}) => {
      if (!el) return;
      landing(el, from);
      arm(el, gsap.from(el, { duration: 1.1, ease: 'expo.out', ...from, clearProps: 'transform,opacity,clipPath', ...extra }), at);
    };

    // Headings are split into masked words once, for as long as motion runs, so they can rise again every time. The
    // heading keeps its words as its accessible name, and printing or a change of setting puts the plain text back.
    for (const head of all(HEADS).filter(el => !el.closest(SKIP) && !(wide && el.closest('.h-track')))) {
      const text = head.textContent.trim(), words = text.split(/\s+/), kept = [...head.childNodes];
      head.replaceChildren(...words.flatMap(w => {
        const clip = document.createElement('span'), rise = document.createElement('span');
        clip.className = 'h-wd'; clip.setAttribute('aria-hidden', 'true'); rise.textContent = w; clip.append(rise);
        return [clip, ' '];
      }));
      head.setAttribute('aria-label', text);
      mended.push(() => { head.replaceChildren(...kept); head.removeAttribute('aria-label'); });
      arm(head, gsap.from(all('.h-wd > span', head), { yPercent: 118, rotation: 7, duration: 1.15, stagger: .055, ease: 'power4.out', transformOrigin: '0% 100%' }), { ...at, start: 'top 92%' });
    }

    // Persuasive lists: each point rises out of its own rule, one after another, like lines being set in a ledger, and
    // the last point hands the eye to the next step: the problem leads into "See what it costs", and the closing
    // reasons lead into the price button.
    const sequence = (list, points, next) => {
      if (!list || !points.length) return;
      landing(points, { clipPath: 'inset' });
      const tl = gsap.timeline()
        .from(points, { yPercent: 45, opacity: 0, clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, stagger: .22, ease: 'expo.out', clearProps: 'transform,opacity,clipPath' });
      if (next.length) tl.from(next, { y: 22, opacity: 0, duration: .85, stagger: .1, ease: 'power3.out', clearProps: 'transform,opacity' }, '-=.45');
      arm(list, tl, { ...at, start: 'top 80%' });
    };
    sequence($('.h-why-list'), all('.h-why-list li'), all('.h-down'));
    sequence($('.h-close-list'), all('.h-close-list li'), all('.h-close-acts a'));
    // Credentials: the ledger is inked in from left to right, one row after the next.
    all('.h-cred li').forEach((li, i) => once(li, { x: -18, opacity: 0, clipPath: 'inset(0% 100% 0% 0%)', duration: 1.3, ease: 'power4.inOut', delay: i * .07 }));
    once($('.h-end .go'), { scale: .7, opacity: 0, duration: 1.1, ease: 'back.out(1.7)' });
    // Prices: the big number wipes on from the left while its figures roll up from zero to the real range, the table
    // opens from the top and its rows cascade in, and the button pops.
    const big = $('.h-eg strong'), figures = big?.firstChild, words = figures?.nodeType === 3 ? figures.nodeValue : null;
    if (big) {
      landing(big, { clipPath: 'inset' });
      const count = { p: 0 };
      const tl = gsap.timeline().from(big, { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.4, ease: 'expo.inOut', clearProps: 'clipPath' });
      if (words) tl.to(count, { p: 1, duration: 1.5, ease: 'power3.out', onUpdate: () => { figures.nodeValue = words.replace(/\d+/g, n => Math.round(n * count.p)); }, onComplete: () => { figures.nodeValue = words; } }, 0);
      arm(big, tl, at);
      if (words) mended.push(() => { figures.nodeValue = words; });
    }
    once($('.h-cost .go'), { scale: .75, opacity: 0, ease: 'back.out(1.6)' });
    const table = $('.h-cost-table');
    if (table) {
      landing(table, { clipPath: 'inset' });
      arm(table, gsap.timeline()
        .from(table, { clipPath: 'inset(0% 0% 100% 0%)', y: 50, duration: 1.3, ease: 'expo.inOut', clearProps: 'transform,clipPath' })
        .from(all('tbody tr', table), { y: 26, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out', clearProps: 'transform,opacity' }, .45), { ...at, start: 'top 85%' });
    }
    // Two ways to cover a mortgage: each row flips down into place like the page of a ledger.
    all('.h-ways .pair tr').forEach((tr, i) => once(tr, { rotationX: -75, transformOrigin: '50% 0%', transformPerspective: 700, opacity: 0, duration: 1.2, delay: .06 * (i % 4) }));
    // The letter floats up on a slight angle and settles; Matt's photo opens on it like a lens, person first.
    once($('.h-sheet'), { y: 140, rotation: 3.5, scale: .93, opacity: 0, duration: 1.6 });
    const photo = $('.h-sheet figure');
    if (photo) {
      landing(photo, { clipPath: 'circle' });
      arm(photo, gsap.from(photo, { clipPath: 'circle(0% at 50% 45%)', duration: 1.5, delay: .35, ease: 'expo.inOut', clearProps: 'clipPath' }), { ...at, trigger: $('.h-sheet') || photo, start: 'top 80%' });
    }
    all('.ways a').forEach((a, i) => once(a, { y: 30, scale: .9, opacity: 0, duration: .9, delay: i * .09, ease: 'back.out(1.5)' }));
    // What to expect: lines slide in from alternating sides; the feedback note slides in from the right.
    all('.h-expect li').forEach((li, i) => once(li, { x: (i % 2 ? 1 : -1) * Math.min(110, innerWidth * .26), opacity: 0, clipPath: i % 2 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', duration: 1.2 }));
    once($('.h-tell'), { x: Math.min(140, innerWidth * .3), opacity: 0, duration: 1.3 });
    // States float up a few at a time with a slight alternating turn.
    all('.h-ten li').forEach((li, i) => once(li, { y: 60, rotation: i % 2 ? -4 : 4, opacity: 0, duration: 1.1, delay: (i % 2) * .07 }));
    // Where to go next: cards float up with a turn and come to rest.
    all('.rows a').forEach((a, i) => once(a, { y: 90, rotation: i % 2 ? -2.5 : 2.5, opacity: 0, duration: 1.3, delay: (i % 2) * .06 }));
    once($('.h-next .go'), { scale: .75, opacity: 0, ease: 'back.out(1.6)' });

    // Plain blocks simply rise, a few at a time.
    const blocks = all(RISE).filter(el => !el.matches(ENTRANCES) && !el.closest(SKIP) && !(wide && el.closest('.h-track')));
    blocks.forEach((el, i) => once(el, { y: 44, opacity: 0, duration: 1, delay: (i % 3) * .06 }, { clearProps: 'opacity,transform' }));

    // Keyboard users never land on something still waiting to come in.
    const focus = e => { for (const [el, t] of armed) if (el.contains(e.target) && t.progress() < 1) t.progress(1); };
    document.addEventListener('focusin', focus);
    return () => { document.removeEventListener('focusin', focus); mended.forEach(fn => fn()); armed.length = 0; };
  }

  // Depth tied to the scroll itself. Phones get a stronger, still gentle, amount so it can actually be seen.
  function drift(wide) {
    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    if (!$('.reading-progress')) document.body.append(bar);
    gsap.fromTo('.reading-progress', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
    // The hero photograph sinks slower than the page while the headline stays where it is, like a film still behind a
    // title card (the slow zoom on arrival is CSS, in brand.css).
    if ($('.f-hero')) gsap.fromTo('.f-stills', { yPercent: 0 }, { yPercent: wide ? 8 : 10, ease: 'none', scrollTrigger: { trigger: '.f-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.fromTo('.h-sheet figure', { y: wide ? 46 : 30 }, { y: wide ? -26 : -30, ease: 'none', scrollTrigger: { trigger: '.h-sheet', start: 'top bottom', end: 'bottom top', scrub: true } });
    // Step pictures drift inside their frames on phones.
    if (!wide) for (const img of all('.h-wall img')) gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, scale: 1.14, ease: 'none', scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    // The big price number and the map get their own slower layer.
    gsap.fromTo('.h-eg strong', { y: 24 }, { y: -24, ease: 'none', scrollTrigger: { trigger: '.h-eg', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.h-map svg', { y: wide ? 50 : 36, rotation: -3 }, { y: wide ? -40 : -24, rotation: 0, ease: 'none', scrollTrigger: { trigger: '.h-map', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.h-ohio', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.h-map', start: 'top 85%', end: 'top 25%', scrub: 1 } });
  }

  // Reduced motion: no movement and no smooth scrolling, but sections still fade in gently as they arrive, in either
  // direction. A block is only faded out again once it has left the screen completely.
  function lite() {
    const fades = outer().concat(all('.h-steps')).filter(el => !el.closest(SKIP));
    gsap.set(fades.filter(el => below(el, false)), { opacity: 0 });
    const showBatch = batch => gsap.to(batch, { opacity: 1, duration: .6, stagger: .05, ease: 'power1.out', overwrite: true, clearProps: 'opacity' });
    const hide = batch => gsap.set(batch, { opacity: 0, overwrite: true });
    ScrollTrigger.batch(fades, { start: 'top bottom', end: 'bottom top', onLeave: hide, onLeaveBack: hide });
    ScrollTrigger.batch(fades, { start: 'top 92%', end: 'bottom 8%', interval: .1, onEnter: showBatch, onEnterBack: showBatch });
    const focus = e => { const hit = fades.filter(el => el.contains(e.target)); if (hit.length) gsap.set(hit, { clearProps: 'opacity' }); };
    document.addEventListener('focusin', focus);
    ScrollTrigger.refresh();
    return () => { document.removeEventListener('focusin', focus); gsap.set(fades, { clearProps: 'opacity' }); };
  }

  // No GSAP: the same blocks fade in with an observer, or simply stay put. They fade in again whenever they are
  // scrolled back to: a block that has left the screen completely waits again.
  function plain() {
    if (!('IntersectionObserver' in window) || !window.matchMedia) return;
    const calm = matchMedia(CALM).matches;
    // A block waits only once it is fully off the screen, never while any of it can be seen.
    const gone = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) if (!isIntersecting) { target.classList.remove('glide-in'); target.classList.add('glide-wait'); }
    });
    const seen = new IntersectionObserver(entries => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (isIntersecting) { target.classList.remove('glide-wait'); target.classList.add('glide-in'); }
        else if (boundingClientRect.top > 0 && !target.classList.contains('glide-in')) target.classList.add('glide-wait');
      }
    }, { rootMargin: '0px 0px -7% 0px' });
    if (!calm) outer().forEach(el => { seen.observe(el); gone.observe(el); });
  }

  // Every block with an entrance, leaving out any that sit inside another, so nothing fades twice.
  function outer() {
    const list = all(RISE + ', ' + ENTRANCES + ', ' + HEADS);
    return list.filter(el => !list.some(p => p !== el && p.contains(el)));
  }
})();
