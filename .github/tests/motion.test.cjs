// Shared motion layer: motion.css and motion.js on the home page, /price/, guides and local pages.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');
const ROOT = path.join(__dirname, '../..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const css = read('motion.css'), js = read('motion.js');

const pages = ['index.html', 'price/index.html',
  ...fs.readdirSync(path.join(ROOT, 'learn')).filter(f => f.endsWith('.html')).map(f => 'learn/' + f).filter(f => read(f).includes('stylesheet')),
  ...fs.readdirSync(path.join(ROOT, 'local')).filter(d => fs.existsSync(path.join(ROOT, 'local', d, 'index.html'))).map(d => `local/${d}/index.html`)];

test('every main page loads the shared motion files from the right place, deferred and after its own scripts', () => {
  assert.ok(pages.length > 40);
  for (const page of pages) {
    const html = read(page), pre = html.match(/href="((?:\.\.\/)*)contact\.css"/)[1];
    assert.equal(html.split(`<link rel="stylesheet" href="${pre}motion.css?v=1">`).length, 2, page);
    assert.equal(html.split(`<script defer src="${pre}motion.js?v=1"></script>`).length, 2, page);
    const scripts = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(m => m[1]), local = scripts.filter(s => !/^https:/.test(s));
    if (page === 'index.html') assert.equal(local.at(-2), 'motion.js?v=1', 'home-motion.js stays last');
    else assert.equal(local.at(-1), pre + 'motion.js?v=1', page);
    const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]);
    assert.equal(sheets.at(-1), pre + 'motion.css?v=1', page + ' loads motion.css after its own styles');
  }
  for (const f of ['motion.css', 'motion.js']) assert.ok(fs.existsSync(path.join(ROOT, f)));
});

test('pages cross-fade natively, and not at all when motion is unwelcome', () => {
  assert.match(css, /@view-transition\{navigation:auto;types:ba-page\}/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{@view-transition\{navigation:none\}\}/);
  assert.match(css, /html:active-view-transition-type\(ba-page\)::view-transition-old\(root\)/);
  assert.match(css, /html:active-view-transition-type\(ba-page\)::view-transition-new\(root\)/);
});

test('nothing is hidden by the resting CSS, and print or reduced motion always shows everything', () => {
  const [resting, rest] = css.split('@media screen and (prefers-reduced-motion:no-preference){');
  assert.ok(rest, 'reveals live inside a no-preference block');
  const rules = resting.replace(/\/\*[^]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
  assert.match(resting, /@keyframes mo-page-out/);
  assert.doesNotMatch(rules, /opacity:0|mo-wait/);
  assert.match(rest, /\.mo-wait:not\(\.mo-in\)\{opacity:0;translate:0 22px\}/);
  assert.match(css, /@media print,\(prefers-reduced-motion:reduce\)\{\s*\.mo-wait,\.mo-in\{opacity:1!important;translate:none!important;scale:none!important;clip-path:none!important\}/);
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

function run({ reduce = false, fine = true, home = false, found = {} } = {}) {
  const log = { listeners: {}, observers: [], frames: [], timers: [] };
  const media = q => ({ matches: q.includes('reduce') ? reduce : fine, addEventListener() {} });
  const page = {
    innerHeight: 800, innerWidth: 1280,
    matchMedia: media,
    document: {
      querySelector: q => (q === '.h-walk' && home ? {} : null),
      querySelectorAll: q => found[q] || [],
      addEventListener: (k, f) => (log.listeners['doc:' + k] = f), removeEventListener: k => delete log.listeners['doc:' + k]
    },
    getComputedStyle: el => ({ backgroundImage: el.bg }),
    addEventListener: (k, f) => (log.listeners[k] = f), removeEventListener: k => delete log.listeners[k],
    requestAnimationFrame: f => (log.frames.push(f), log.frames.length), cancelAnimationFrame() {},
    setTimeout: (f, ms) => log.timers.push([f, ms]),
    IntersectionObserver: class {
      constructor(cb, opts) { this.cb = cb; this.opts = opts; this.seen = new Set(); log.observers.push(this); }
      observe(el) { this.seen.add(el); } unobserve(el) { this.seen.delete(el); } disconnect() { this.seen.clear(); }
    }
  };
  page.window = page;
  runInNewContext(js, page);
  MATCH_GLOW = js.match(/const GLOW = '([^']+)'/)[1];
  return { log, page };
}
const query = name => js.match(new RegExp(`const ${name} = '([^']+)'`))[1];

test('only blocks still below the screen wait, and they arrive in order, a few at a time, once', () => {
  const near = element('near', 300), far = element('far', 1400), farther = element('farther', 1500);
  const { log } = run({ found: { [query('BLOCKS')]: [near, far, farther] } });
  assert.ok(!near.classes.has('mo-wait'));
  assert.ok(far.classes.has('mo-wait') && farther.classes.has('mo-wait'));
  const seen = log.observers[0];
  assert.deepEqual([...seen.seen], [far, farther]);
  seen.cb([{ target: farther, isIntersecting: true }, { target: far, isIntersecting: true }]);
  log.frames.shift()();
  assert.ok(far.classes.has('mo-in') && farther.classes.has('mo-in'));
  assert.deepEqual([far.props['--mo-d'], farther.props['--mo-d']], ['0ms', '70ms']);
  assert.equal(seen.seen.size, 0, 'each block is observed until it has been shown, then never again');
  log.timers.forEach(([f]) => f());
  assert.ok(!far.classes.has('mo-wait') && !far.classes.has('mo-in') && far.props['--mo-d'] === undefined, 'classes are cleaned up after the entrance');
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

test('reduced motion and the home page get no reveals, seams or parallax', () => {
  for (const opts of [{ reduce: true }, { home: true }]) {
    const far = element('far', 2000), sec = element('sec', 1500), img = element('img', 900);
    const { log } = run({ ...opts, found: { [query('BLOCKS')]: [far], [query('SECTIONS')]: [element('first', 0), sec], [query('PARALLAX')]: [img] } });
    assert.ok(!far.classes.has('mo-wait') && !sec.classes.has('mo-seam') && !img.classes.has('mo-px'));
    assert.equal(log.observers.length, 0);
    assert.equal(log.listeners.scroll, undefined);
  }
});

test('section seams skip the first section and any section that already paints a background image', () => {
  const first = element('first', 0), plain = element('plain', 1200), painted = element('painted', 1800, { bg: 'url(x.webp)' });
  const { log } = run({ found: { [query('SECTIONS')]: [first, plain, painted] } });
  assert.ok(!first.classes.has('mo-seam') && plain.classes.has('mo-seam') && !painted.classes.has('mo-seam'));
  const open = log.observers.find(o => o.seen.has(plain));
  open.cb([{ target: plain, isIntersecting: true }]);
  assert.ok(plain.classes.has('mo-open'));
});

test('parallax moves visible accents with translate3d only, gently, and less on phones', () => {
  const img = element('img', 0);
  const { log, page } = run({ found: { [query('PARALLAX')]: [img] } });
  const watch = log.observers.find(o => o.seen.has(img));
  watch.cb([{ target: img, isIntersecting: true }]);
  log.frames.shift()();
  const y = () => Number(img.style.transform.match(/^translate3d\(0,(-?[\d.]+)px,0\)$/)[1]);
  assert.ok(Math.abs(y()) <= 18 && y() !== 0);
  assert.equal(typeof log.listeners.scroll, 'function');
  page.innerWidth = 390; img.top = 2000; log.listeners.scroll(); log.frames.shift()();
  assert.ok(Math.abs(y()) <= 8);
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

test('the motion layer leaves pricing, intake and safety flags alone', () => {
  assert.match(read('quote-submit.js'), /ENABLED\s*=\s*false/);
  assert.doesNotMatch(js + css, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|PRICE\.|quote-submit|ENABLED/);
  assert.doesNotMatch(js + css, /★|rating|review/i);
});
