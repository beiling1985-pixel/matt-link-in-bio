// Home page motion: GSAP, ScrollTrigger and Lenis. The page is complete without this file, and nothing is hidden
// in the markup or the resting CSS, so a blocked script, reduced motion or printing always leaves readable content.
(() => {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];
  const { gsap, ScrollTrigger, Lenis } = window;
  const CALM = '(prefers-reduced-motion: reduce)';
  const RISE = '.h-cred li, .h-path, .h-steps li, .h-end, .h-eg, .h-cost .go, .h-cost-table, .h-ways .pair tr, .h-sheet, .h-expect li, .h-tell, .client-notes figure, .h-ten li, .faq details, .rows a, .h-next .go';
  const HEADS = '.h-cred h2, .h-open h2, .h-how h2, .h-cost h2, .h-ways h2, .h-letter h2, .h-expect h2, .h-states h2, .h-ask h2, .h-next h2';

  if (!gsap || !ScrollTrigger) return plain();
  gsap.registerPlugin(ScrollTrigger);

  // Line breaks and the length of the walk both depend on the web fonts, but never wait long for them.
  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise(done => setTimeout(done, 1200))]) : Promise.resolve();
  fonts.then(start);

  function start() {
    const mm = gsap.matchMedia();
    mm.add({
      moves: '(prefers-reduced-motion: no-preference)',
      wide: '(min-width: 960px) and (min-height: 540px) and (prefers-reduced-motion: no-preference)'
    }, ctx => {
      if (!ctx.conditions.moves) return;
      // Keep native scrolling on narrow screens, including the swipeable cards.
      const undo = ctx.conditions.wide ? [smooth(), walk()] : [];
      undo.push(reveal(ctx.conditions.wide));
      drift(ctx.conditions.wide);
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
    const menu = $('#menu'), root = document.documentElement;
    const hold = () => { root.classList.contains('ba-open') || (menu?.matches(':popover-open')) ? lenis.stop() : lenis.start(); };
    const watch = new MutationObserver(hold);
    watch.observe(root, { attributes: true, attributeFilter: ['class'] });
    menu?.addEventListener('toggle', hold);

    return () => {
      document.removeEventListener('click', jump);
      menu?.removeEventListener('toggle', hold);
      watch.disconnect();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }

  // The showcase: scrolling down walks sideways past four kinds of coverage and three steps.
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

    // Each picture slides a little inside its frame, and each step turns on one more window.
    const along = (trigger, start, end) => ({ trigger, containerAnimation: across, start, end });
    for (const art of all('.a-art', track)) gsap.fromTo(art, { scale: 1.12, xPercent: -5 }, { xPercent: 5, ease: 'none', scrollTrigger: { ...along(art.parentNode, 'left right', 'right left'), scrub: true } });
    for (const words of all('.h-words', track)) gsap.from(words.children, { x: 70, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out', scrollTrigger: { ...along(words, 'left 88%'), once: true } });
    const added = [];
    for (const wall of all('.h-wall[data-before]', track)) {
      const dim = document.createElement('img');
      dim.src = wall.dataset.before; dim.alt = '';
      gsap.set(dim, { position: 'absolute', inset: 0 });
      wall.append(dim); added.push(dim);
      gsap.to(dim, { opacity: 0, duration: .9, ease: 'power1.inOut', scrollTrigger: { ...along(wall, 'left 58%'), toggleActions: 'play none none reverse' } });
    }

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

  // Headlines rise a line at a time and blocks follow. Only what is still below the screen ever starts hidden.
  function reveal(wide) {
    const below = el => el.getBoundingClientRect().top > innerHeight * .92 && !(wide && el.closest('.h-track'));
    const mended = [];
    for (const head of all(HEADS).filter(below)) {
      const words = head.textContent.trim().split(/\s+/), kept = [...head.childNodes];
      head.replaceChildren(...words.flatMap(w => { const s = document.createElement('span'); s.textContent = w; return [s, ' ']; }));
      const lines = [];
      let top;
      for (const s of [...head.children]) {
        if (top === undefined || Math.abs(s.offsetTop - top) > 4) { lines.push([]); top = s.offsetTop; }
        lines.at(-1).push(s.textContent);
      }
      head.replaceChildren(...lines.flatMap(line => {
        const clip = document.createElement('span'), rise = document.createElement('span');
        clip.className = 'h-ln'; rise.textContent = line.join(' '); clip.append(rise);
        return [clip, ' '];
      }));
      const mend = () => head.replaceChildren(...kept);
      mended.push(mend);
      gsap.from(all('.h-ln > span', head), { yPercent: 115, duration: 1, stagger: .09, ease: 'power4.out', onComplete: mend, scrollTrigger: { trigger: head, start: 'top 86%', once: true } });
    }

    const blocks = all(RISE).filter(below);
    gsap.set(blocks, { opacity: 0, y: 34 });
    const showBatch = batch => gsap.to(batch, { opacity: 1, y: 0, duration: .85, stagger: .07, ease: 'power3.out', overwrite: true, clearProps: 'opacity,transform' });
    ScrollTrigger.batch(blocks, { start: 'top 90%', once: true, interval: .08, onEnter: showBatch, onEnterBack: showBatch });
    return () => mended.forEach(fn => fn());
  }

  // Slow movement tied to the scroll itself.
  function drift(wide) {
    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    if (!$('.reading-progress')) document.body.append(bar);
    gsap.fromTo('.reading-progress', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
    gsap.fromTo('.h-frame img', { yPercent: 0 }, { yPercent: 4.5, ease: 'none', scrollTrigger: { trigger: '.h-frame', start: 'top top', end: 'bottom top', scrub: true } });
    if (wide) gsap.fromTo('.h-sheet figure', { y: 46 }, { y: -26, ease: 'none', scrollTrigger: { trigger: '.h-sheet', start: 'top bottom', end: 'bottom top', scrub: true } });
    else for (const art of all('.h-plate .a-art')) gsap.fromTo(art, { scale: 1.1, yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: art.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.h-ohio', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.h-map', start: 'top 85%', end: 'top 25%', scrub: 1 } });
  }

  // No GSAP: the same blocks fade in with an observer, or simply stay put.
  function plain() {
    if (!('IntersectionObserver' in window) || !window.matchMedia || matchMedia(CALM).matches) return;
    const seen = new IntersectionObserver(entries => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (isIntersecting) { seen.unobserve(target); target.classList.add('glide-in'); }
        else if (boundingClientRect.top > 0) target.classList.add('glide-wait');
        else seen.unobserve(target);
      }
    }, { rootMargin: '0px 0px -7% 0px' });
    all(RISE + ', ' + HEADS).forEach(el => seen.observe(el));
  }
})();
