// Shared motion layer: motion.css and motion.js on the home page, /price/, guides and local pages.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');
const ROOT = path.join(__dirname, '../..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const css = read('motion.css'), js = read('motion.js');

const FAMILY = ['mortgage-protection', 'income-protection', 'final-expenses', 'policy-review', 'how-it-works', 'tools', 'meet-matt', 'faqs'];
const pages = ['index.html', 'price/index.html', ...FAMILY.map(d => d + '/index.html'),
  ...fs.readdirSync(path.join(ROOT, 'learn')).filter(f => f.endsWith('.html')).map(f => 'learn/' + f).filter(f => read(f).includes('stylesheet')),
  ...fs.readdirSync(path.join(ROOT, 'local')).filter(d => fs.existsSync(path.join(ROOT, 'local', d, 'index.html'))).map(d => `local/${d}/index.html`)];

test('every main page loads the shared motion files from the right place, deferred and after its own scripts', () => {
  assert.ok(pages.length > 40);
  for (const page of pages) {
    const html = read(page), pre = html.match(/href="((?:\.\.\/)*)contact\.css"/)[1];
    assert.equal(html.split(`<link rel="stylesheet" href="${pre}motion.css?v=6">`).length, 2, page);
    assert.equal(html.split(`<script defer src="${pre}motion.js?v=6"></script>`).length, 2, page);
    const scripts = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(m => m[1]), local = scripts.filter(s => !/^https:/.test(s));
    if (page === 'index.html') assert.equal(local.at(-2), 'motion.js?v=6', 'home-motion.js stays last');
    else assert.equal(local.at(-1), pre + 'motion.js?v=6', page);
    const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]);
    assert.equal(sheets.at(-1), pre + 'motion.css?v=6', page + ' loads motion.css after its own styles');
  }
  for (const f of ['motion.css', 'motion.js']) assert.ok(fs.existsSync(path.join(ROOT, f)));
});

test('pages wipe over each other natively, hold the header and bar still, reach /price/ fast, and only fade when motion is unwelcome', () => {
  assert.match(css, /@view-transition\{navigation:auto;types:ba-page\}/);
  assert.match(css, /html:active-view-transition-type\(ba-page\)::view-transition-old\(root\)\{animation:mo-page-out \.5s/);
  assert.match(css, /html:active-view-transition-type\(ba-page\)::view-transition-new\(root\)\{animation:mo-page-in \.62s/);
  assert.match(css, /@keyframes mo-page-in\{from\{clip-path:inset\(100% 0 0 0 round [^)]*\)[^}]*\}to\{clip-path:inset\(0 0 0 0 round 0 0 0 0\)/, 'the curtain glides between two inset shapes');
  assert.match(css, /header\.top\{view-transition-name:ba-head\}\s*\.bar\{view-transition-name:ba-bar\}/);
  for (const part of ['group', 'old', 'new']) for (const name of ['ba-head', 'ba-bar']) assert.ok(css.includes(`::view-transition-${part}(${name})`), part + name);
  assert.match(css, /html:has\(\.house\):active-view-transition-type\(ba-page\)::view-transition-new\(root\)\{animation:mo-fade-in \.16s/);
  const calm = css.split('@media(prefers-reduced-motion:reduce){\n html:active-view-transition-type')[1];
  assert.ok(calm, 'reduced motion has its own page transition');
  assert.match(calm.split('}\n}')[0], /mo-fade-out[^}]*\}\s*html:active-view-transition-type\(ba-page\)::view-transition-new\(root\)\{animation:mo-fade-in/);
  assert.doesNotMatch(calm.split('}\n}')[0], /mo-page/);
});

test('nothing is hidden by the resting CSS, and print or reduced motion always shows everything', () => {
  const [resting, rest] = css.split('@media screen and (prefers-reduced-motion:no-preference){');
  assert.ok(rest, 'reveals live inside a no-preference block');
  // The one exception is .mo-leave, which motion.js adds only at the instant a link is opening.
  const rules = resting.replace(/\/\*[^]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '').replace(/html\.mo-leave :is\(main,footer\)\{[^}]*\}/g, '');
  assert.match(resting, /@keyframes mo-page-out/);
  assert.doesNotMatch(rules, /opacity:0|mo-wait/);
  assert.match(rest, /\.mo-wait:not\(\.mo-in\)\{opacity:0;translate:0 40px\}/);
  assert.match(css, /@media print\{\s*\.mo-wait,\.mo-in\{opacity:1!important;translate:none!important;scale:none!important;rotate:none!important;clip-path:none!important\}/);
  const lite = css.split('@media screen and (prefers-reduced-motion:reduce){')[1].split('\n}')[0];
  assert.match(lite, /\.mo-in\{transition:opacity \.6s ease/);
  assert.match(lite, /\.mo-wait,\.mo-in\{translate:none!important;scale:none!important;rotate:none!important;clip-path:none!important\}/, 'reduced motion fades, never moves');
  assert.doesNotMatch(css, /\b(top|left|margin|height|width):[^;}]*transition|transition:[^;}]*\b(top|left|margin|height|width)\b/, 'only paint and compositor properties animate');
});

test('cursor effects exist only for fine pointers and never touch pointer events', () => {
  const block = css.split('@media(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){')[1].split('@media print')[0];
  assert.ok(block);
  const outside = css.replace(block, '');
  for (const rule of ['.mo-glow{', '.mo-hot{', '.mo-pull{']) assert.ok(block.includes(rule), rule);
  assert.doesNotMatch(outside, /\.mo-(glow|hot)\b/, 'no spotlight outside the fine-pointer block');
  assert.deepEqual(outside.match(/\.mo-pull\{[^}]*\}/g), ['.mo-pull{translate:none!important}'], 'outside it, the lean is only ever switched off');
  assert.doesNotMatch(css + js, /pointer-events/);
});

// ---- A stand-in page for motion.js ----
function element(name, top = 0, { bg = 'none', parent = null, inside = [] } = {}) {
  const classes = new Set(), props = {};
  const el = {
    name, top, parentElement: parent, dataset: {}, disabled: false,
    classList: { add: (...c) => c.forEach(x => classes.add(x)), remove: (...c) => c.forEach(x => classes.delete(x)), contains: c => classes.has(c), toggle: (c, on) => on ? classes.add(c) : classes.delete(c) },
    style: { transform: '', setProperty: (k, v) => props[k] = v, removeProperty: k => delete props[k] },
    props, classes, bg,
    getBoundingClientRect: () => ({ top: el.top, left: 0, width: 200, height: 100 }),
    compareDocumentPosition: other => other.top > el.top ? 4 : 2,
    closest: q => (q.includes('.mo-wait') ? (classes.has('mo-wait') ? el : null) : inside.some(s => q.split(/,\s*/).includes(s)) ? el : (q === MATCH_GLOW && el.glow ? el : null)),
    matches: q => q.split(/,\s*/).some(s => el.is?.includes(s))
  };
  return el;
}
let MATCH_GLOW;

function run({ reduce = false, fine = true, home = false, found = {}, native = false, house = false } = {}) {
  const log = { listeners: {}, observers: [], frames: [], timers: [] };
  const media = q => ({ matches: q.includes('reduce') ? reduce : fine, addEventListener() {} });
  const page = {
    innerHeight: 800, innerWidth: 1280,
    matchMedia: media,
    document: {
      querySelector: q => (q === '.h-walk' && home ? {} : q === '.house' && house ? {} : null),
      documentElement: element('root'),
      querySelectorAll: q => found[q] || [],
      addEventListener: (k, f) => (log.listeners['doc:' + k] = f), removeEventListener: k => delete log.listeners['doc:' + k]
    },
    getComputedStyle: el => ({ backgroundImage: el.bg }),
    addEventListener: (k, f) => (log.listeners[k] = f), removeEventListener: k => delete log.listeners[k],
    requestAnimationFrame: f => (log.frames.push(f), log.frames.length), cancelAnimationFrame() {},
    setTimeout: (f, ms) => log.timers.push([f, ms]), clearTimeout() {},
    IntersectionObserver: class {
      constructor(cb, opts) { this.cb = cb; this.opts = opts; this.seen = new Set(); log.observers.push(this); }
      observe(el) { this.seen.add(el); } unobserve(el) { this.seen.delete(el); } disconnect() { this.seen.clear(); }
    }
  };
  if (native) page.CSSViewTransitionRule = class {};
  page.window = page;
  runInNewContext(js, page);
  MATCH_GLOW = js.match(/const GLOW = '([^']+)'/)[1];
  return { log, page };
}
const query = name => js.match(new RegExp(`const ${name} = '([^']+)'`))[1];

test('only blocks still below the screen wait, and they arrive in order, a few at a time', () => {
  const near = element('near', 300), far = element('far', 1400), farther = element('farther', 1500);
  const { log } = run({ found: { [query('BLOCKS')]: [near, far, farther] } });
  assert.ok(!near.classes.has('mo-wait'));
  assert.ok(far.classes.has('mo-wait') && farther.classes.has('mo-wait'));
  const [seen, gone] = log.observers;
  assert.deepEqual([...seen.seen], [near, far, farther]);
  assert.equal(gone.opts, undefined, 'a block only waits again once it is completely off the screen (no margin)');
  seen.cb([{ target: farther, isIntersecting: true }, { target: far, isIntersecting: true }]);
  log.frames.shift()();
  assert.ok(far.classes.has('mo-in') && farther.classes.has('mo-in'));
  assert.deepEqual([far.props['--mo-d'], farther.props['--mo-d']], ['0ms', '70ms']);
  log.timers.forEach(([f]) => f());
  assert.ok(!far.classes.has('mo-wait') && !far.classes.has('mo-in') && far.props['--mo-d'] === undefined, 'classes are cleaned up after the entrance');
});

test('entrances replay in both directions: a block re-arms only once it has left the screen, and nothing visible is hidden', () => {
  const near = element('near', 300), card = element('card', 1400);
  const { log } = run({ found: { [query('CARDS')]: [card], [query('BLOCKS')]: [near] } });
  const [seen, gone] = log.observers;
  seen.cb([{ target: card, isIntersecting: true }]); log.frames.shift()();
  log.timers.splice(0).forEach(([f]) => f());
  assert.ok(!card.classes.has('mo-wait') && !card.classes.has('mo-card'), 'landed: back to the resting page');
  // Still on screen (or only leaving the entrance margin): nothing changes.
  seen.cb([{ target: card, isIntersecting: false }]);
  gone.cb([{ target: card, isIntersecting: true }]);
  assert.ok(!card.classes.has('mo-wait'));
  // Scrolled completely away (up or down): it waits again, with its own kind of entrance.
  gone.cb([{ target: card, isIntersecting: false }, { target: near, isIntersecting: false }]);
  assert.ok(card.classes.has('mo-wait') && card.classes.has('mo-card') && !card.classes.has('mo-in'));
  assert.ok(near.classes.has('mo-wait'), 'a block that was on screen at the start comes in again when scrolled back to');
  seen.cb([{ target: near, isIntersecting: true }, { target: card, isIntersecting: true }]); log.frames.shift()();
  assert.ok(near.classes.has('mo-in') && card.classes.has('mo-in'), 'and plays again on the way back');
  // A stale clean-up from an earlier run never strips a block that has re-armed since.
  gone.cb([{ target: card, isIntersecting: false }]);
  log.timers.splice(0).forEach(([f]) => f());
  assert.ok(card.classes.has('mo-wait'));
});

test('/price/ keeps its entrances fire-once and never re-arms anything', () => {
  const far = element('far', 1400);
  const log = { observers: [] };
  const page = {
    innerHeight: 800, innerWidth: 390, matchMedia: q => ({ matches: false, addEventListener() {} }),
    document: { querySelector: q => (q === '#tool' ? {} : null), documentElement: element('root'), querySelectorAll: q => (q === query('BLOCKS') ? [far] : []), addEventListener() {} },
    getComputedStyle: () => ({ backgroundImage: 'none' }), addEventListener() {}, removeEventListener() {}, requestAnimationFrame: f => f(), cancelAnimationFrame() {}, setTimeout() {}, clearTimeout() {},
    IntersectionObserver: class { constructor(cb, opts) { this.cb = cb; log.observers.push(this); } observe() {} unobserve() {} disconnect() {} }
  };
  page.window = page;
  runInNewContext(js, page);
  assert.equal(log.observers.length, 2, 'one entrance observer plus seams, and no re-arming observer');
  assert.match(js, /const REPLAY = !doc\.querySelector\('#tool'\)/);
});

test('pictures open from a crop, cards settle, and a block nested inside another is left to its parent', () => {
  const card = element('card', 1200), inner = element('inner', 1210, { parent: card }), pic = element('pic', 1300);
  run({ found: { [query('CARDS')]: [card], [query('BLOCKS')]: [inner], [query('MEDIA')]: [pic] } });
  assert.ok(card.classes.has('mo-card') && pic.classes.has('mo-media'));
  assert.ok(!inner.classes.has('mo-wait'));
});

test('keyboard focus and printing reveal anything still waiting', () => {
  const far = element('far', 2000), other = element('other', 2200);
  const { log } = run({ found: { [query('BLOCKS')]: [far, other] } });
  log.listeners['doc:focusin']({ target: far });
  assert.ok(far.classes.has('mo-in'));
  log.listeners.beforeprint();
  assert.ok(!other.classes.has('mo-wait'));
});

test('the estimator, header, dialogs and the price house are never animated', () => {
  const quiz = element('quiz', 1500, { inside: ['.house'] }), bar = element('bar', 1500, { inside: ['.bar'] });
  run({ found: { [query('BLOCKS')]: [quiz, bar] } });
  assert.ok(!quiz.classes.has('mo-wait') && !bar.classes.has('mo-wait'));
  for (const s of ['.house', '.hand', '.windows', '[data-in]', 'dialog', 'header']) assert.ok(query('SKIP').includes(s), s);
});

test('reduced motion gets lite fades without seams or parallax, and the home page gets none of these', () => {
  for (const opts of [{ reduce: true }, { home: true }]) {
    const far = element('far', 2000), sec = element('sec', 1500), img = element('img', 900);
    const { log } = run({ ...opts, found: { [query('BLOCKS')]: [far], [query('SECTIONS')]: [element('first', 0), sec], [query('PARALLAX')]: [img] } });
    assert.ok(!sec.classes.has('mo-seam') && !img.classes.has('mo-px'));
    assert.equal(far.classes.has('mo-wait'), Boolean(opts.reduce), 'only reduced motion (not home) waits to fade in');
    assert.equal(log.observers.length, opts.reduce ? 2 : 0);
    assert.equal(log.listeners.scroll, undefined);
  }
});

test('headings wipe on, and cards take turns arriving from the left and the right', () => {
  const head = element('head', 1200), a = element('a', 1300), b = element('b', 1400), c = element('c', 1500);
  run({ found: { [query('HEADS')]: [head], [query('BLOCKS')]: [head], [query('CARDS')]: [a, b, c] } });
  assert.ok(head.classes.has('mo-head'));
  assert.deepEqual([a, b, c].map(el => el.classes.has('mo-r')), [false, true, false]);
  assert.match(css, /\.mo-wait\.mo-card\.mo-r:not\(\.mo-in\)\{translate:64px 24px;rotate:2deg\}/);
});

test('a tap ripple answers touches on buttons and cards, but never mouse clicks, the bar or the estimator', () => {
  const go = element('go', 0); go.is = ['.go'];
  const bar = element('bar', 0, { inside: ['.bar'] });
  const { log } = run();
  const target = el => Object.assign(el, { closest: q => (q.includes('.go') ? el : q.includes('.bar') && el === bar ? el : null), offsetWidth: 1 });
  target(go); target(bar);
  assert.equal(typeof log.listeners['doc:touchstart'], 'function', 'iOS needs a touch listener to show :active');
  const down = log.listeners['doc:pointerdown'];
  down({ pointerType: 'mouse', target: go, clientX: 10, clientY: 10 });
  assert.ok(!go.classes.has('mo-tap'));
  down({ pointerType: 'touch', target: go, clientX: 30, clientY: 40 });
  assert.ok(go.classes.has('mo-tap'));
  assert.deepEqual([go.props['--mx'], go.props['--my']], ['30.0px', '40.0px']);
  down({ pointerType: 'touch', target: bar, clientX: 30, clientY: 40 });
  assert.ok(!bar.classes.has('mo-tap'));
  assert.match(css, /@media\(hover:none\) and \(prefers-reduced-motion:no-preference\),\(pointer:coarse\) and \(prefers-reduced-motion:no-preference\)\{\s*\.mo-tap\{/);
});

test('without native page transitions, ordinary links fade out first, but /price/ and everything else opens at once', () => {
  const { log, page } = run();
  const click = log.listeners.click;
  assert.equal(typeof click, 'function');
  page.location = { origin: 'https://beilingagency.com', pathname: '/', search: '', assign: href => (page.went = href) };
  const root = page.document.documentElement;
  const link = (href, extra = {}) => { const u = new URL(href, 'https://beilingagency.com/'); return { closest: () => ({ href: u.href, origin: u.origin, pathname: u.pathname, search: u.search, target: '', hasAttribute: () => false, ...extra }) }; };
  const go = (href, ev = {}, extra) => { let stopped = false; click({ target: link(href, extra), button: 0, preventDefault: () => (stopped = true), ...ev }); return stopped; };
  for (const [href, ev] of [['/price/', {}], ['/price/?ref=canton-ask', {}], ['https://example.com/', {}], ['/#states', {}], ['/learn/', { metaKey: true }], ['/learn/', { defaultPrevented: true }]]) assert.equal(go(href, ev), false, href);
  assert.equal(go('/learn/', {}, { target: '_blank' }), false);
  assert.ok(!root.classes.has('mo-leave'));
  assert.equal(go('/learn/'), true);
  assert.ok(root.classes.has('mo-leave'));
  const [later, ms] = log.timers.at(-1);
  assert.ok(ms <= 240);
  later();
  assert.equal(page.went, 'https://beilingagency.com/learn/');
  log.listeners.pageshow();
  assert.ok(!root.classes.has('mo-leave'), 'the back button brings the page back as it was');
  assert.equal(run({ native: true }).log.listeners.click, undefined, 'browsers with View Transitions use those instead');
  assert.equal(run({ house: true }).log.listeners.click, undefined, 'never on /price/ itself');
});

test('section seams skip the first section and any section that already paints a background image', () => {
  const first = element('first', 0), plain = element('plain', 1200), painted = element('painted', 1800, { bg: 'url(x.webp)' });
  const { log } = run({ found: { [query('SECTIONS')]: [first, plain, painted] } });
  assert.ok(!first.classes.has('mo-seam') && plain.classes.has('mo-seam') && !painted.classes.has('mo-seam'));
  const open = log.observers.find(o => o.seen.has(plain));
  open.cb([{ target: plain, isIntersecting: true }]);
  assert.ok(plain.classes.has('mo-open'));
});

test('parallax moves visible accents with translate3d only, enough to see on phones but still gentle', () => {
  const img = element('img', 0);
  const { log, page } = run({ found: { [query('PARALLAX')]: [img] } });
  const watch = log.observers.find(o => o.seen.has(img));
  watch.cb([{ target: img, isIntersecting: true }]);
  log.frames.shift()();
  const y = () => Number(img.style.transform.match(/^translate3d\(0,(-?[\d.]+)px,0\)$/)[1]);
  assert.ok(Math.abs(y()) <= 28 && y() !== 0);
  assert.equal(typeof log.listeners.scroll, 'function');
  page.innerWidth = 390; img.top = 2000; log.listeners.scroll(); log.frames.shift()();
  assert.ok(Math.abs(y()) <= 22 && Math.abs(y()) > 8, 'phones get more depth than before, within reason');
  log.listeners.beforeprint();
  assert.equal(img.style.transform, '');
});

test('the cursor spotlight follows a mouse on buttons, leans primary buttons, and ignores touch', () => {
  const button = element('go', 100); button.glow = true; button.is = ['.go'];
  const { log } = run();
  const move = log.listeners['doc:pointermove'];
  assert.equal(typeof move, 'function');
  move({ pointerType: 'touch', target: button, clientX: 150, clientY: 50 });
  assert.equal(log.frames.length, 0);
  move({ pointerType: 'mouse', target: button, clientX: 150, clientY: 125 });
  log.frames.shift()();
  assert.ok(button.classes.has('mo-hot') && button.classes.has('mo-glow') && button.classes.has('mo-pull'));
  assert.equal(button.props['--mx'], '150.0px');
  assert.ok(Math.abs(parseFloat(button.props['--mo-tx'])) <= 3);
  log.listeners['doc:pointerout']({ relatedTarget: null });
  assert.ok(!button.classes.has('mo-hot'));
  assert.equal(button.props['--mo-tx'], '0px');
  assert.equal(run({ fine: false }).log.listeners['doc:pointermove'], undefined, 'touch screens get no cursor layer');
  assert.equal(run({ reduce: true }).log.listeners['doc:pointermove'], undefined);
});

test('family pages vary their entrances, and only blocks below the screen wait for them', () => {
  const kinds = new Set();
  for (const d of FAMILY.concat('')) for (const [, k] of read((d ? d + '/' : '') + 'index.html').matchAll(/data-mo="([a-z]+)"/g)) kinds.add(k);
  for (const k of ['draw', 'lines', 'up', 'float', 'wipe', 'open', 'stagger', 'blind']) assert.ok(kinds.has(k), k);
  for (const k of kinds) assert.match(css, new RegExp(`\\.mo-${k}[.:\\s{]`), 'motion.css styles data-mo="' + k + '"');
  const near = element('near', 200), far = element('far', 1600), list = element('list', 1700);
  near.dataset.mo = 'up'; far.dataset.mo = 'float'; list.dataset.mo = 'stagger'; list.children = [element('a', 1700), element('b', 1710)];
  const { log } = run({ found: { '[data-mo]': [near, far, list] } });
  assert.ok(!near.classes.has('mo-wait'), 'already on screen: left exactly as it is');
  assert.ok(far.classes.has('mo-wait') && far.classes.has('mo-float') && list.classes.has('mo-stagger'));
  assert.deepEqual(list.children.map(c => c.props['--i']), [0, 1]);
  const seen = log.observers.at(-2);
  seen.cb([{ target: far, isIntersecting: true }]); log.frames.shift()();
  assert.ok(far.classes.has('mo-in'));
  log.timers.forEach(([f]) => f());
  assert.ok(!far.classes.has('mo-wait') && !far.classes.has('mo-float'), 'cleaned up after the entrance');
  log.listeners.beforeprint();
  assert.ok(!list.classes.has('mo-wait'), 'printing shows everything');
  // Reduced motion: the moving kinds only fade.
  const lite = css.split('@media screen and (prefers-reduced-motion:reduce){')[1].split('\n}')[0];
  assert.match(lite, /\.mo-li,\.mo-stagger>\*,\.mo-blind img\{translate:none!important;rotate:none!important;scale:none!important\}/);
});

test('the motion layer leaves pricing, intake and safety flags alone', () => {
  assert.match(read('quote-submit.js'), /ENABLED\s*=\s*false/);
  assert.doesNotMatch(js + css, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|PRICE\.|quote-submit|ENABLED/);
  assert.doesNotMatch(js + css, /★|rating|review/i);
});
