const test = require('node:test');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const read = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '../..', f), 'utf8');
const html = read('index.html'), css = read('site.css');
// Removes every block whose opening matches `open`, braces and all.
function withoutBlocks(text, open) {
  let out = '', at = 0, m;
  const re = new RegExp(open.source, 'g');
  while ((m = re.exec(text))) {
    out += text.slice(at, m.index);
    let depth = 1, i = m.index + m[0].length;
    while (depth && i < text.length) { if (text[i] === '{') depth++; else if (text[i] === '}') depth--; i++; }
    at = re.lastIndex = i;
  }
  return out + text.slice(at);
}
function visit({ reduce = false, data, observe = true } = {}) {
  const events = {}, frames = [], classes = [], notes = { hidden: true, append: el => notes.item = el };
  const link = {}, rail = { clientWidth: 390, classList: { add: () => rail.drives = true, remove: () => rail.drives = false } };
  const strip = { style: {}, scrollWidth: 1110, children: [{ offsetLeft: 20 }, { offsetLeft: 200 }], parentElement: rail, getBoundingClientRect: () => ({ top: 400 - page.scrollY, height: 100 }) };
  const media = { matches: reduce, addEventListener: (_, cb) => events.change = cb };
  const card = { classList: { add: name => classes.push(name) } };
  const page = {
    location: { pathname: '/' }, scrollY: 0, innerHeight: 600,
    document: {
      querySelector: q => ({ '.feedback-link': link, '.client-notes': notes, '.credentials ul': strip })[q],
      querySelectorAll: q => q.includes('.credentials li') ? [card] : [],
      createElement: () => ({ style: {}, setAttribute() {}, append(...items) { this.items = items; } }),
      body: { append: el => page.progress = el }, documentElement: { scrollHeight: 1400 }
    },
    matchMedia: () => media,
    addEventListener: (key, cb) => events[key] = cb, removeEventListener: key => delete events[key],
    requestAnimationFrame: cb => frames.push(cb), cancelAnimationFrame: () => frames.length = 0
  };
  if (observe) page.IntersectionObserver = class {
    constructor(cb) { events.enter = cb; }
    observe(el) { assert.equal(el, card); }
    unobserve(el) { assert.equal(el, card); delete events.enter; }
    disconnect() { delete events.enter; }
  };
  page.window = page;
  runInNewContext(read('reviews-data.js'), page);
  if (data) page.beilingFeedback = data;
  runInNewContext(read('site.js'), page);
  return { events, frames, classes, notes, link, strip, media, page, card };
}

test('credentials and feedback stay available without scripts or published reviews', () => {
  // Matt confirmed he works with top-rated carriers, so this exact sentence is allowed (no names, logos, counts or ratings).
  for (const detail of ['NPN 20440165', 'OH, GA, NC, SC, TN, KY, IN, MI, WI, TX', 'Matt compares plans from multiple top-rated insurance carriers',
    'No-pressure quotes', 'Medina, Ohio', 'Term life and policy reviews', 'Annual policy reviews', 'file a claim']) assert.ok(html.includes(detail));
  assert.match(html, /class="press feedback-link" href="sms:\+14704703871/);
  assert.doesNotMatch(html, /★|☆|aggregateRating|ratingValue|reviewCount|<blockquote/i);
  const { notes, page } = visit();
  assert.equal(notes.hidden, true);
  for (const entry of page.beilingFeedback.reviews) {
    assert.equal(entry.verified, true);
    assert.ok(entry.by.trim() && entry.quote.trim());
  }
});

test('no unverified, incomplete or unsafe feedback is published', () => {
  const { notes, link } = visit({ data: { googleReviewUrl: 'https://g.page.invalid/r/test/review',
    reviews: [null, { verified: true }, { verified: 'true', quote: 'x', by: 'y' }, { verified: true, quote: ' ', by: 'y' }] } });
  assert.equal(notes.hidden, true);
  assert.equal(link.href, undefined);
});

test('approved data renders literally and a configured Google URL enables the review link', () => {
  const googleReviewUrl = 'https://g.page/r/TEST_ONLY/review';
  const { notes, link } = visit({ data: { googleReviewUrl, reviews: [{ verified: true, quote: '<b>', by: '&' }] } });
  assert.equal(link.href, googleReviewUrl);
  assert.equal(link.textContent, 'Leave a Google Review');
  assert.equal(notes.hidden, false);
  assert.deepEqual(notes.item.items.map(el => el.textContent), ['<b>', '&']);
});

test('entrances run once, scroll events share a frame and progress follows the page', () => {
  const { events, frames, classes, strip, page, card } = visit();
  events.enter([{ target: card, isIntersecting: false }]);
  assert.deepEqual(classes, []);
  events.enter([{ target: card, isIntersecting: true, boundingClientRect: { top: 200 } }]);
  assert.deepEqual(classes, ['glide-in']);
  assert.equal(events.enter, undefined);
  frames.shift()();
  const start = strip.style.transform;
  page.scrollY = 400;
  events.scroll(); events.scroll();
  assert.equal(frames.length, 1);
  frames.shift()();
  assert.notEqual(strip.style.transform, start);
  assert.equal(page.progress.style.transform, 'scaleX(0.5)');
  assert.doesNotThrow(() => visit({ observe: false }));
});

test('license cards move a whole set at a time, from the first to the last', () => {
  const { events, frames, strip, page } = visit();
  const shift = () => Math.abs(strip.style.transform.match(/^translate3d\((-?[\d.]+)px,0,0\)$/)[1]);
  frames.shift()();
  assert.equal(shift(), 0);
  assert.equal(strip.parentElement.drives, true);
  const stops = new Set();
  for (page.scrollY = 0; page.scrollY < 400; page.scrollY += 10) { events.scroll(); frames.shift()(); stops.add(shift()); }
  assert.deepEqual([...stops], [0, 360, 720]);
  page.scrollY = 400; events.scroll(); frames.shift()();
  assert.equal(shift(), 720);
  strip.scrollWidth = 390; events.scroll(); frames.shift()();
  assert.equal(shift(), 0);
  assert.ok(!visit({ reduce: true }).strip.parentElement.drives);
});

test('content is hidden only by the running script, below the screen, when motion is welcome', () => {
  const { events, classes, card } = visit(), home = read('home.css');
  events.enter([{ target: card, isIntersecting: false, boundingClientRect: { top: 900 } }]);
  assert.deepEqual(classes, ['glide-wait']);
  events.enter([{ target: card, isIntersecting: true, boundingClientRect: { top: 500 } }]);
  assert.deepEqual(classes, ['glide-wait', 'glide-in']);
  assert.doesNotMatch(html, /glide-wait/);
  // Whatever sits inside a no-preference block, or a keyframe that always ends visible, can't leave anything hidden.
  const still = withoutBlocks(home, /@media[^{]*prefers-reduced-motion:no-preference[^{]*\{/).replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
  assert.doesNotMatch(still, /opacity:0|glide-wait/);
  assert.match(home, /\.glide-wait:not\(\.glide-in[^{]*\{opacity:0\}/);
  assert.match(html, /href="home\.css\?v=\d+" media="screen"/);
});

test('reduced motion stops the observer, pending frame, strip and progress at startup or mid-scroll', () => {
  const { events, media, frames, strip } = visit({ reduce: true });
  assert.equal(events.scroll, undefined);
  assert.equal(events.enter, undefined);
  assert.equal(frames.length, 0);
  media.matches = false; events.change(); frames.shift()();
  events.scroll(); media.matches = true; events.change();
  assert.equal(events.scroll, undefined);
  assert.equal(events.enter, undefined);
  assert.equal(frames.length, 0);
  assert.equal(strip.style.transform, '');
  assert.match(css, /prefers-reduced-motion:reduce\)\{\s*\.credentials ul[^}]*transform:none!important\}\s*\.reading-progress\{display:none/);
});

// ---- The walk: GSAP, ScrollTrigger and Lenis on the home page ----
const motion = read('home-motion.js');
const LIBRARIES = ['gsap@3.12.7/dist/gsap.min.js', 'gsap@3.12.7/dist/ScrollTrigger.min.js', 'lenis@1.1.20/dist/lenis.min.js'].map(p => 'https://cdn.jsdelivr.net/npm/' + p);

// Runs home-motion.js against a stand-in page and records what it asks GSAP and Lenis to do.
function walkHome({ wide = true, moves = true, libraries = true, reduce = !moves, setup } = {}) {
  const log = { tweens: [], triggers: [], queries: null, added: [], removed: [], lenis: [], observed: [], ticks: [], window: {} };
  const element = name => {
    const classes = new Set();
    return {
      name, style: {}, dataset: { stop: name }, children: [], childNodes: [], scrollWidth: 5000, clientWidth: 1440, textContent: name, classes,
      classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c), toggle: (c, on) => on ? classes.add(c) : classes.delete(c) },
      setAttribute() {}, hasAttribute: () => false, contains: () => false, prepend() {}, after() {}, addEventListener() {}, removeEventListener() {}, append() {}, remove() {}, replaceChildren() {}, focus() {},
      matches: () => false, closest: () => null, getBoundingClientRect: () => ({ top: 2000, bottom: 2900, left: 0, right: 100 }),
      querySelector: q => find(q), querySelectorAll: q => q === '[data-stop]' ? [find('one'), find('two')] : []
    };
  };
  const known = {}, find = q => known[q] ??= element(q);
  find('.h-walk').nextElementSibling = element('after');
  // Tweens and timelines remember whether they were paused, played, rewound or finished.
  const handle = extra => Object.assign({ state: 'running', eventCallback() {}, kill() {}, scrollTrigger: { kill() {} },
    pause(at) { this.state = at === 0 ? 'rewound' : 'paused'; return this; }, play() { this.state = 'playing'; return this; },
    progress(p) { if (p === undefined) return this.state === 'done' ? 1 : 0; if (p === 1) this.state = 'done'; return this; } }, extra);
  const tween = kind => (target, ...vars) => { const h = handle({ kind, target, vars: vars.at(-1) }); log.tweens.push(h); return h; };
  const page = {
    document: { querySelector: q => q === '.reading-progress' ? null : find(q), querySelectorAll: q => (known.all?.(q)) ?? (q.includes('.h-cred li') ? [find('block')] : []), createElement: element, body: element('body'), documentElement: element('html'), addEventListener() {}, removeEventListener() {} },
    location: { hash: '' }, history: { pushState() {} }, innerHeight: 900, innerWidth: 1440, setTimeout, clearTimeout,
    getComputedStyle: () => ({ scrollPaddingLeft: '20px', top: '14px' }),
    requestAnimationFrame: f => (log.frame = f, 1), cancelAnimationFrame() {}, removeEventListener: k => delete log.window[k], scrollTo() {}, scrollBy() {}, addEventListener: (k, cb) => log.window[k] = cb,
    matchMedia: () => ({ matches: reduce }), MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { constructor(cb) { log.enter = cb; } observe(el) { log.observed.push(el); } unobserve() {} }
  };
  if (libraries) {
    page.ScrollTrigger = { update: () => {}, sort() {}, refresh() {}, create: vars => (log.triggers.push(vars), vars), batch(targets, vars) { (log.batches ??= []).push([targets, vars]); log.batch = targets; log.batchVars = vars; } };
    page.gsap = {
      registerPlugin: p => assert.equal(p, page.ScrollTrigger), timeline: vars => { const tl = handle({ vars, steps: [] }); tl.from = tl.to = (target, v) => { tl.steps.push({ target, vars: v }); log.tweens.push({ kind: 'tl', target, vars: v, tl }); return tl; }; log.timelines = (log.timelines || []).concat(tl); return tl; }, to: tween('to'), from: tween('from'), fromTo: tween('fromTo'), set() {}, getProperty: () => 0, utils: { clamp: () => 0 },
      ticker: { add: f => log.added.push(f), remove: f => log.removed.push(f), lagSmoothing: n => log.lag = n },
      matchMedia: () => ({ add(queries, fn) { log.queries = queries; log.cleanup = fn({ conditions: { wide: wide && moves, moves } }); }, revert() { log.reverted = true; log.cleanup?.(); } })
    };
    page.Lenis = class { constructor(o) { this.o = o; log.lenis.push(this); } on(k, f) { this[k] = f; } raf(t) { this.time = t; } stop() {} start() {} destroy() { this.gone = true; } };
  }
  page.window = page;
  setup?.(find, known, page);
  runInNewContext(motion, page);
  return new Promise(done => setImmediate(() => done({ log, page, find })));
}

test('the CSP adds only the motion CDN and keeps every other limit', () => {
  const csp = Object.fromEntries(html.match(/Content-Security-Policy" content="([^"]*)"/)[1].split(';').map(p => p.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  assert.deepEqual(csp['script-src'], ["'self'", 'https://cdn.jsdelivr.net', 'https://www.clarity.ms', 'https://*.clarity.ms']);
  assert.deepEqual(csp['connect-src'], ['https://*.clarity.ms', 'https://icl-agent-api.onrender.com/v1/public/price-check', 'https://icl-agent-api.onrender.com/v1/public/site-count']);
  for (const k of ['object-src', 'form-action', 'base-uri']) assert.deepEqual(csp[k], ["'none'"], k);
  for (const k of ['default-src', 'style-src', 'font-src']) assert.equal(csp[k], undefined, k + ' would need to allow Google Fonts');
});

test('motion libraries are pinned, checksummed, deferred and loaded after the page\'s own scripts', () => {
  const scripts = [...html.matchAll(/<script ([^>]*)src="([^"]+)"([^>]*)>/g)].map(m => ({ src: m[2], tag: m[0] })), order = scripts.map(s => s.src);
  assert.deepEqual(order.filter(s => /^https:/.test(s)), LIBRARIES);
  for (const s of scripts) assert.match(s.tag, /\bdefer\b/, s.src);
  for (const src of LIBRARIES) assert.match(scripts.find(s => s.src === src).tag, /integrity="sha384-[\w+/]{64}" crossorigin="anonymous"/);
  assert.ok(order.indexOf('site.js?v=7') < order.indexOf(LIBRARIES[0]));
  assert.equal(order.at(-1), 'home-motion.js?v=12');
});

test('home assets have current cache keys and the typefaces are self-hosted', () => {
  for (const asset of ['href="site.css?v=9"', 'href="home.css?v=13"', 'href="brand.css?v=3"', 'src="site.js?v=7"', 'src="brand.js?v=2"', 'src="home-motion.js?v=12"']) assert.equal(html.split(asset).length, 2, asset);
  // Fraunces and DM Sans come from our own assets/ folder (with their OFL licences), so no Google Fonts request.
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic/);
  for (const font of ['Fraunces_400Regular.woff', 'Fraunces_400Regular_Italic.woff', 'DMSans_400Regular.woff']) assert.match(html, new RegExp('<link rel="preload" href="assets/' + font + '" as="font" type="font/woff" crossorigin>'));
  for (const f of ['fraunces-OFL.txt', 'dm-sans-OFL.txt']) assert.ok(require('node:fs').existsSync(require('node:path').join(__dirname, '../../assets', f)), f);
});

test('the showcase markup has seven named stops and nothing hidden', () => {
  const walk = html.match(/<section class="h-walk"[^]*?<\/section>/)[0];
  assert.deepEqual([...walk.matchAll(/data-stop="([^"]+)"/g)].map(m => m[1]), ['Keep the house', 'My funeral and final bills', 'My family’s income', 'A policy I already have',
    'Answer a few questions', 'See your price right away', 'Get the exact price when you’re ready']);
  assert.match(walk, /class="h-stage"[^]*class="h-track"[^]*class="h-gauge" aria-hidden="true"[^]*<b>1<\/b> of 7/);
  assert.doesNotMatch(walk, /is-walking|\sstyle=|\shidden[\s>]|glide-wait/);
});

test('wide screens pin the showcase and scrub it sideways', async () => {
  const { log, find } = await walkHome(), across = log.tweens.find(t => t.target === find('.h-track') && t.vars.scrollTrigger?.pin);
  assert.match(log.queries.wide, /\(min-width: 960px\).*\(prefers-reduced-motion: no-preference\)/);
  const st = across.vars.scrollTrigger;
  assert.deepEqual([st.pin, st.scrub, st.invalidateOnRefresh, across.vars.ease], [true, 1, true, 'none']);
  assert.equal(across.vars.x(), -(5000 - 1440));
  assert.equal(st.end(), '+=3560');
  assert.ok(find('.h-walk').classes.has('is-walking'));
  assert.match(read('home.css').split('@media(min-width:960px){')[1], /\.is-walking/);
  assert.doesNotMatch(read('home.css').split('@media(min-width:960px){')[0], /\.is-walking/);
  log.cleanup();
  assert.ok(!find('.h-walk').classes.has('is-walking'));
});

test('Lenis runs on the GSAP clock and is taken down with it', async () => {
  const { log, page } = await walkHome(), [lenis] = log.lenis;
  assert.equal(lenis.scroll, page.ScrollTrigger.update);
  log.added[0](1.5);
  assert.equal(lenis.time, 1500);
  assert.equal(log.lag, 0);
  log.window.beforeprint();
  assert.equal(log.reverted, true);
  assert.equal(lenis.gone, true);
  assert.deepEqual(log.removed, log.added);
});

test('phones scroll natively without pinning, and reduced motion gets a lite fade with no movement', async () => {
  const phone = await walkHome({ wide: false });
  assert.equal(phone.log.tweens.some(t => t.vars.scrollTrigger?.pin), false);
  assert.ok(!phone.find('.h-walk').classes.has('is-walking'));
  assert.equal(phone.log.lenis.length, 0);
  const calm = await walkHome({ moves: false });
  assert.deepEqual([calm.log.tweens.length, calm.log.lenis.length], [0, 0]);
  assert.deepEqual([calm.log.batch.length, calm.log.batch[0]], [1, calm.find('block')]);
  const [hide] = calm.log.batches;
  assert.deepEqual([hide[1].start, hide[1].end, typeof hide[1].onLeaveBack], ['top bottom', 'bottom top', 'function'], 'reduced motion fades again too, re-armed only off the screen');
  calm.log.batchVars.onEnter(calm.log.batch);
  const fade = calm.log.tweens.at(-1).vars;
  assert.equal(fade.opacity, 1);
  for (const k of ['x', 'y', 'xPercent', 'yPercent', 'scale', 'rotation', 'clipPath']) assert.equal(fade[k], undefined, k);
  assert.match(read('home.css'), /@media\(prefers-reduced-motion:reduce\)\{\s*@keyframes h-fade\{from\{opacity:0\}\}/);
});

// A stand-in carousel: two cards, a scrolling row and the gauge under it.
function carousel(find, known) {
  const row = find('.h-cards'), gauge = find('.h-swipe');
  const card = (name, left) => Object.assign(find(name), { offsetLeft: left, dataset: { stop: name }, getBoundingClientRect: () => ({ left: left - row.scrollLeft, top: 2000 }), querySelector: q => find(name + q) });
  const cards = [card('first card', 20), card('second card', 340)];
  Object.assign(row, { scrollLeft: 0, scrollWidth: 700, clientWidth: 390, getBoundingClientRect: () => ({ left: 0, top: 2000 }), querySelectorAll: q => q === '.h-path' ? cards : [], addEventListener: (k, f) => row[k] = f });
  gauge.querySelector = q => find('gauge ' + q);
  known.all = q => q === '.h-swipe' ? [gauge] : undefined;
  return { row, gauge, cards };
}

test('phones swipe the coverage cards natively, with a gauge that follows the front card', async () => {
  let parts;
  const { log, find } = await walkHome({ wide: false, setup: (f, known) => parts = carousel(f, known) });
  const { row, gauge, cards } = parts;
  assert.ok(row.classes.has('is-swiping'));
  assert.equal(find('gauge b').textContent, 1);
  assert.equal(find('gauge .h-swipe-name').textContent, 'first card');
  assert.ok(cards[0].classes.has('is-front'));
  row.scrollLeft = 310; row.scroll(); log.frame();
  assert.equal(find('gauge b').textContent, 2);
  assert.equal(find('gauge .h-swipe-name').textContent, 'second card');
  assert.equal(find('gauge i').style.transform, 'scaleX(1.0000)');
  assert.ok(gauge.classes.has('is-used'));
  assert.match(find('second card.a-art').style.transform, /^translate3d\(-?[\d.]+%,0,0\) scale\(1\.2\)$/);
  // The entrance opens each picture out of a rounded inset and brightens the words, but never slides a card sideways
  // (which would widen the snapping row on iOS) and never starts from nothing, so the dark section is never empty.
  const open = log.tweens.find(t => t.kind === 'tl' && t.target[0] === find('first card.h-plate'));
  assert.ok(open && /^inset\(9% 7% 9% 7% round 22px\)$/.test(open.vars.clipPath), 'pictures open out of a rounded frame');
  const words = log.tweens.find(t => t.kind === 'tl' && t.target[0] === find('first card.h-words'));
  assert.ok(words && words.vars.opacity > 0, 'the words start dimmed, not invisible');
  assert.ok(log.tweens.filter(t => t.tl === open.tl).every(t => t.vars.x === undefined && t.vars.xPercent === undefined && t.vars.rotation === undefined), 'nothing moves sideways inside the row');
  const rewind = log.triggers.find(t => t.trigger === row && t.onLeaveBack);
  assert.deepEqual([rewind.start, rewind.end], ['top bottom', 'bottom top'], 'it rewinds only once the row is fully off the screen');
  rewind.onLeaveBack(); assert.equal(open.tl.state, 'rewound');
  log.triggers.find(t => t.trigger === row && t.onEnterBack).onEnterBack(); assert.equal(open.tl.state, 'playing', 'and plays again scrolling back up');
  log.cleanup();
  assert.ok(!row.classes.has('is-swiping') && !gauge.classes.has('is-used'));
  assert.equal(find('gauge .h-swipe-name').textContent, 'first card');
});

test('the swipe gauge is reserved in the markup, decorative, and shown only on phones with motion', () => {
  const walk = html.match(/<section class="h-walk"[^]*?<\/section>/)[0], home = read('home.css');
  assert.match(walk, /<\/div>\n<div class="h-swipe" aria-hidden="true"><span class="h-swipe-n"><b>1<\/b> \/ 4<\/span><span class="h-swipe-name">Keep the house<\/span>/);
  assert.match(home, /\.h-gauge,\.h-swipe\{display:none\}/);
  const phone = home.split('@media(width < 960px) and (prefers-reduced-motion:no-preference){')[1].split('\n}\n')[0];
  assert.match(phone, /\.h-swipe\{[^}]*display:grid/);
  assert.match(phone, /\.h-cards\{scroll-snap-type:x mandatory/);
  assert.match(home.split('@media(width < 960px){')[1].split('\n}\n')[0], /overflow-x:auto;[^}]*overflow-y:hidden;/, 'the row only ever scrolls sideways');
  assert.match(home, /\.is-swiping \.h-path:not\(\.is-front\) \.h-words\{opacity:\.72\}/, 'side cards stay above 4.5:1');
  assert.doesNotMatch(home, /is-stacked|position:sticky[^}]*\}\s*\.is-stacked/, 'How it works no longer stacks sticky cards');
});

test('How it works is a timeline: numbered nodes on a rail, readable without scripts, drawn by motion.js on phones', () => {
  const walk = html.match(/<section class="h-walk"[^]*?<\/section>/)[0], home = read('home.css');
  assert.match(walk, /<ol class="h-steps" data-mo="timeline">/);
  assert.deepEqual([...walk.matchAll(/<span class="h-node" aria-hidden="true">(\d)<\/span>/g)].map(m => m[1]), ['1', '2', '3']);
  // The rail and the nodes are part of the resting page (no script, print, reduced motion); only the brass line is drawn.
  assert.match(home, /\.h-steps::before\{content:"";position:absolute;left:21px/);
  assert.match(home, /\.h-node\{position:absolute;left:-58px/);
  assert.doesNotMatch(home.split('/* Prices */')[0], /\.h-node\{[^}]*opacity:0/);
  assert.match(home.split('@media(min-width:960px){')[1], /\.h-steps::before\{left:0;right:0;top:22px/, 'on desktop the rail runs across');
});

test('desktop draws a brass line across the steps as the wall walks past, and each number pops', async () => {
  const { log, find } = await walkHome();
  const line = log.tweens.find(t => t.vars.scaleX === 1 && t.vars.scrollTrigger?.containerAnimation);
  assert.ok(line, 'the line is tied to the sideways walk');
  assert.equal(line.target.className, 'h-hline');
  assert.equal(line.vars.scrollTrigger.scrub, true);
});

test('desktop dark chapters rise over the page as a curtain and fold back, scrubbed both ways', async () => {
  const sections = [];
  const { log, find } = await walkHome({ setup: (f, known) => {
    known.all = q => q === '.h-walk, .h-states' ? (sections.push(f('.h-walk'), f('.h-states')), sections) : undefined;
  } });
  const opens = log.tweens.filter(t => t.vars.clipPath === 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)' && t.vars.y === 0);
  const folds = log.tweens.filter(t => /round 0px 0px 44px 44px\)$/.test(t.vars.clipPath || ''));
  assert.equal(opens.length, 2); assert.equal(folds.length, 2);
  assert.ok([...opens, ...folds].every(t => t.vars.scrollTrigger.scrub));
  assert.ok(sections.every(s => s.classes.has('has-backdrop')));
  log.cleanup();
  assert.ok(sections.every(s => !s.classes.has('has-backdrop')));
});

test('phones keep the dark chapters solid and round only their corners, so the section is never a blank box', async () => {
  const sections = [], caps = [];
  const { log, find } = await walkHome({ wide: false, setup: (f, known, page) => {
    known.all = q => q === '.h-walk, .h-states' ? (sections.push(f('.h-walk'), f('.h-states')), sections) : undefined;
    const make = page.document.createElement;
    page.document.createElement = name => { const el = make(name); caps.push(el); return el; };
  } });
  assert.ok(sections.every(s => s.classes.has('has-caps') && !s.classes.has('has-backdrop')), 'no tall clipped backdrop on phones');
  const capTweens = log.tweens.filter(t => Array.isArray(t.target) && t.target.length === 2 && t.target.every(c => /^h-cap h-cap-/.test(c.className)));
  assert.equal(capTweens.length, 4);
  assert.ok(capTweens.every(t => t.vars.scrollTrigger.scrub && !t.vars.scrollTrigger.pin && t.vars.clipPath === undefined && t.vars.y === undefined), 'only transform moves, scrubbed with the scroll, so it reverses');
  assert.deepEqual(capTweens.map(t => t.vars.scale), [0, 1, 0, 1], 'top corners square off as it rises, bottom corners round as it leaves');
  assert.equal(log.tweens.some(t => t.vars.scrollTrigger?.pin), false);
  assert.ok(find('.h-close').classes.has('has-wash'), 'the closing block warms with a colour wash');
  const home = read('home.css');
  assert.match(home, /\.h-cap\{position:absolute;z-index:1;width:30px;height:30px;will-change:transform\}/);
  log.cleanup();
  assert.ok(sections.every(s => !s.classes.has('has-caps')) && !find('.h-close').classes.has('has-wash'));
});

test('every home entrance replays in both directions and is only rewound off the screen', async () => {
  const { log, find } = await walkHome({ wide: false });
  const plays = log.triggers.filter(t => t.onEnter && t.onEnterBack), rewinds = log.triggers.filter(t => t.onLeave && t.onLeaveBack);
  assert.ok(plays.length > 3 && plays.length === rewinds.length, 'each entrance has a play trigger and a rewind trigger');
  assert.ok(rewinds.every(t => t.start === 'top bottom' && t.end === 'bottom top'), 'rewound only when fully off the screen, above or below');
  assert.doesNotMatch(motion, /once: true/, 'nothing is fire-once any more');
  // A heading keeps its words as its accessible name while it is split for the rise.
  assert.match(motion, /head\.setAttribute\('aria-label', text\)/);
  assert.match(motion, /clip\.setAttribute\('aria-hidden', 'true'\)/);
  // Desktop: pieces on the walk replay too, rewinding only once they are off the stage.
  assert.match(motion, /ScrollTrigger\.create\(\{ \.\.\.along\(trigger, 'left right', 'right left'\), onLeave: \(\) => tween\.pause\(0\), onLeaveBack: \(\) => tween\.pause\(0\) \}\)/);
});

test('home motion never touches the header, the contact bar, dialogs or anything on /price/', () => {
  assert.match(motion, /const SKIP = 'header, \.bar, dialog, \[popover\]'/);
  for (const q of ['.house', '.hand', '.windows', '[data-in]', 'quote-submit', 'ENABLED']) assert.ok(!motion.includes(q), q);
  assert.doesNotMatch(motion, /fetch\(|sendBeacon|localStorage/);
  const home = read('home.css');
  assert.doesNotMatch(home.split('/* Footer and shared pieces */')[1].split('@media(max-width:359px)')[0], /animation|transition/, 'the bar keeps its own timing');
});

test('without the libraries, blocks fade in with an observer, or stay put when motion is unwelcome', async () => {
  const { log, find } = await walkHome({ libraries: false }), block = find('block');
  assert.deepEqual(log.observed, [block, block], 'one observer shows blocks, the other re-arms them once off the screen');
  log.enter([{ target: block, isIntersecting: false, boundingClientRect: { top: 2000 } }]);
  assert.ok(block.classes.has('glide-wait'));
  log.enter([{ target: block, isIntersecting: true, boundingClientRect: { top: 500 } }]);
  assert.ok(block.classes.has('glide-in'));
  assert.equal((await walkHome({ libraries: false, reduce: true })).log.observed.length, 0);
});
