// December 29 upgrade: one brass accent reserved for primary conversion buttons, How it works as a scroll-drawn
// timeline (never sticky stacked cards), page openings in CSS, and the restored, truthful carriers line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');
const ROOT = path.join(__dirname, '../..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FAMILY = ['mortgage-protection', 'income-protection', 'final-expenses', 'policy-review', 'how-it-works', 'tools', 'meet-matt', 'faqs'];
const PAGES = ['index.html', ...FAMILY.map(d => d + '/index.html')];
const brand = read('brand.css'), motionCss = read('motion.css'), motionJs = read('motion.js');
const words = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// WCAG relative luminance and contrast for #rrggbb.
const lum = hex => { const [r, g, b] = hex.match(/\w\w/g).map(h => parseInt(h, 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

test('brass is defined once and its label passes WCAG AA on every stop of the button', () => {
  const tokens = Object.fromEntries([...brand.match(/:root\{--cta-hi:[^}]+\}/)[0].matchAll(/--(cta[-a-z]*):(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
  assert.deepEqual(Object.keys(tokens), ['cta-hi', 'cta', 'cta-lo', 'cta-ink']);
  for (const stop of ['cta-hi', 'cta', 'cta-lo']) assert.ok(contrast(tokens['cta-ink'], tokens[stop]) >= 4.5, stop + ' ' + contrast(tokens['cta-ink'], tokens[stop]).toFixed(2));
  // And the button itself stands apart from Pine, where most of the dark sections sit.
  assert.ok(contrast(tokens.cta, '#103d35') >= 3, 'brass stands out on Pine');
  assert.match(read('site.css'), /\.bar3 a:last-child\{background:linear-gradient\(180deg,#f6d595,#e6b768 55%,#c8913f\)/, 'the sticky bar My price wears the same brass');
});

test('brass is reserved for primary conversion buttons: price, booking and Text us my numbers', () => {
  for (const f of PAGES) {
    const html = read(f);
    const gold = [...html.matchAll(/<a class="([^"]*\bf-gold\b[^"]*)" data-cta="([^"]+)"[^>]*>([^]*?)<\/a>/g)];
    assert.ok(gold.length >= 2, f);
    for (const [, , cta, label] of gold) {
      assert.match(cta, /(?:^header-book$|-book$|-price$|-text$)/, f + ' ' + cta);
      assert.match(words(label), /^(?:Get my price|Book|Choose a time|Talk through|Discuss|Review my policy|Text us my numbers|Text our team my questions)/, f + ' ' + cta);
    }
    assert.match(html, /<a class="f-btn f-gold f-book" data-cta="header-book"/, f + ': the header Book a call is brass');
    assert.match(html, /<a class="f-btn f-gold" data-cta="footer-book"/, f);
    // Secondary actions stay quiet.
    assert.doesNotMatch(html, /class="[^"]*f-gold[^"]*" data-cta="(?:[a-z]+-compare|hero-book|plan-book|[a-z]+-calc-book)"/, f);
    for (const [, cta] of html.matchAll(/data-cta="([a-z]+-calc-text|plan-text)"/g)) assert.match(html, new RegExp(`class="f-textme f-gold" data-cta="${cta}"`), f + ' ' + cta);
  }
  assert.match(words(read('index.html')), /Text us my numbers/, 'the wording stays');
});

test('the brass sheen and lift live on page buttons only, never pulse, and stop for reduced motion', () => {
  assert.match(brand, /\.fam :is\(main,footer\) :is\(\.f-gold,\.go,\.ways a:first-child\)::before\{content:'';position:absolute;inset:0;z-index:-1/);
  assert.doesNotMatch(brand.split('/* ---- Brass')[1].split('/* ---- Page openings')[0], /animation|infinite/, 'no constant pulsing');
  assert.match(brand, /@media\(prefers-reduced-motion:reduce\)\{\.fam :is\(main,footer\) :is\(\.f-gold,\.go,\.ways a:first-child\)::before\{display:none\}/);
});

test('How it works moves as a timeline on home and every family page, never as sticky stacked cards', () => {
  for (const f of ['how-it-works/index.html', 'mortgage-protection/index.html', 'income-protection/index.html', 'final-expenses/index.html', 'policy-review/index.html', 'meet-matt/index.html']) assert.match(read(f), /<div class="f-steps" data-mo="timeline">/, f);
  assert.deepEqual([...read('how-it-works/index.html').matchAll(/<h3><span class="f-num">(\d\d)<\/span> /g)].map(m => m[1]), ['01', '02', '03', '04']);
  assert.doesNotMatch(brand + read('home.css'), /position:sticky;top:calc\(14px \+ var\(--stack|is-stacked/);
  // The rail and nodes are resting CSS, so the steps read as a timeline without scripts.
  assert.match(brand, /\.fam \.f-steps\[data-mo=timeline\]::before\{content:'';position:absolute;left:11px/);
  // motion.js draws the line only when motion is welcome, with transform alone, and never pins anything.
  const fn = motionJs.split('function timeline()')[1].split('\n  }\n')[0];
  assert.match(fn, /if \(!lists\.length \|\| calm\.matches\) return;/);
  assert.match(fn, /'scaleY\('/);
  assert.match(fn, /top > edge\) step\.classList\.add\('mo-later'\)/, 'only steps below the screen may start hidden');
  assert.doesNotMatch(fn, /pin|scrollTo|preventDefault|wheel/);
  assert.match(motionCss, /@media print\{[^]*\.mo-rail\{display:none!important\}/);
});

// A stand-in page for motion.js with one timeline list.
function runTimeline({ reduce = false, wide = false, inWalk = false } = {}) {
  const listeners = {}, frames = [], observed = [];
  const step = top => { const cls = new Set(), el = { top, classList: { add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), contains: c => cls.has(c) }, cls, getBoundingClientRect: () => ({ top: el.top }) }; return el; };
  const steps = [step(300), step(1200), step(1700)], cls = new Set(), children = [...steps];
  const list = { dataset: { mo: 'timeline' }, children, cls, classList: { add: c => cls.add(c), remove: c => cls.delete(c) }, prepend: el => children.unshift(el), getBoundingClientRect: () => ({ top: 200, height: 1600 }), closest: q => (q === '.h-walk' && inWalk ? {} : null) };
  const made = [];
  const page = {
    innerHeight: 800, innerWidth: 390,
    matchMedia: q => ({ matches: q.includes('reduce') ? reduce : q.includes('min-width: 960px') ? wide : true, addEventListener() {} }),
    document: { querySelector: () => null, querySelectorAll: q => (q === '[data-mo="timeline"]' ? [list] : []), documentElement: { classList: { add() {}, remove() {} } }, addEventListener: (k, f) => (listeners['doc:' + k] = f), createElement: () => { const el = { style: {}, setAttribute() {}, remove() { el.gone = true; } }; made.push(el); return el; } },
    getComputedStyle: () => ({ backgroundImage: 'none' }), addEventListener: (k, f) => (listeners[k] = f), removeEventListener() {},
    requestAnimationFrame: f => frames.push(f), cancelAnimationFrame() {}, setTimeout() {}, clearTimeout() {},
    IntersectionObserver: class { constructor(cb) { this.cb = cb; } observe(el) { observed.push(this); this.el = el; } unobserve() {} disconnect() {} }
  };
  page.window = page;
  runInNewContext(motionJs, page);
  return { list, steps, made, listeners, frames, observed };
}

test('the brass line follows the scroll, lights each step as it arrives, and leaves visible steps alone', () => {
  const { list, steps, made, listeners, frames, observed } = runTimeline();
  assert.ok(list.cls.has('mo-timeline'));
  const rail = made.find(el => el.className === 'mo-rail');
  assert.ok(rail && list.children[0] === rail);
  assert.deepEqual(steps.map(s => s.cls.has('mo-later')), [false, true, true], 'only steps below the screen wait');
  assert.deepEqual(steps.map(s => s.cls.has('mo-from-r')), [false, true, false], 'steps take turns from the left and the right');
  const watch = observed.find(o => o.el === list);
  watch.cb([{ target: list, isIntersecting: true }]);
  frames.shift()();
  assert.match(rail.style.transform, /^scaleY\(0\.\d{4}\)$/);
  assert.deepEqual(steps.map(s => s.cls.has('mo-lit')), [true, false, false]);
  steps[1].top = 400; listeners.scroll(); frames.shift()();
  assert.ok(steps[1].cls.has('mo-lit'), 'the next step lights when the line reaches it');
  listeners['doc:focusin']({ target: { closest: () => steps[2] } });
  assert.ok(steps[2].cls.has('mo-lit'), 'keyboard focus never lands on a hidden step');
  listeners.beforeprint();
  assert.ok(rail.gone && !list.cls.has('mo-timeline') && steps.every(s => !s.cls.has('mo-later')), 'paper gets the resting timeline');
});

test('scrolling back up, steps that left the screen light up and slide in again, and visible steps stay lit', () => {
  const { steps, listeners, frames, observed, list } = runTimeline();
  const watch = observed.find(o => o.el === list);
  watch.cb([{ target: list, isIntersecting: true }]); frames.shift()();
  steps[1].top = 400; listeners.scroll(); frames.shift()();
  assert.ok(steps[1].cls.has('mo-lit'));
  // Back up a little: step 2 is still on screen (below the line), so it stays exactly as it is.
  steps[1].top = 700; listeners.scroll(); frames.shift()();
  assert.ok(steps[1].cls.has('mo-lit'), 'nothing on screen is hidden again');
  // Further up: step 2 is now completely below the screen, so it waits for the line again.
  steps[1].top = 900; listeners.scroll(); frames.shift()();
  assert.ok(!steps[1].cls.has('mo-lit') && steps[1].cls.has('mo-later'));
  steps[1].top = 400; listeners.scroll(); frames.shift()();
  assert.ok(steps[1].cls.has('mo-lit'), 'and it plays again on the way back down');
  // The whole list scrolls off the screen: every step re-arms, including the first one, which started visible.
  watch.cb([{ target: list, isIntersecting: false }]);
  assert.ok(steps.every(s => s.cls.has('mo-later') && !s.cls.has('mo-lit')));
  assert.match(motionJs, /else if \(REPLAY && \(top > innerHeight \|\| bottom < 0\)\) rearm\(step\)/);
});

test('reduced motion and the desktop walk leave the timeline at rest', () => {
  assert.ok(!runTimeline({ reduce: true }).list.cls.has('mo-timeline'));
  assert.ok(!runTimeline({ wide: true, inWalk: true }).list.cls.has('mo-timeline'), 'home-motion.js walks it sideways instead');
  assert.ok(runTimeline({ wide: true }).list.cls.has('mo-timeline'), 'family pages draw it at every width');
});

test('page openings are CSS that always ends visible, fade only with reduced motion, and keep every headline word', () => {
  const open = brand.split('/* ---- Page openings')[1];
  assert.match(open, /@media screen and \(prefers-reduced-motion:no-preference\)\{/);
  for (const [, body] of open.matchAll(/\.fam main>section:first-child[^{]*\{animation:([^}]*)\}/g)) assert.match(body, /\bbackwards\b/, 'ends on the resting page');
  assert.match(open, /@media screen and \(prefers-reduced-motion:reduce\)\{\s*@keyframes f-fade\{from\{opacity:0\}\}/);
  for (const f of PAGES) {
    const h1 = read(f).match(/<h1[^>]*>([^]*?)<\/h1>/)[1];
    assert.match(h1, /^(?:<span class="f-ln"><span>[^]*?<\/span><\/span>)+$/, f);
    assert.ok(words(h1).length > 8, f);
  }
  assert.match(words(read('index.html').match(/<h1[^>]*>[^]*?<\/h1>/)[0]), /^Protect the life you’ve built\.$/);
  // motion.js leaves the opening section to brand.css.
  assert.match(motionJs, /!el\.closest\('main > section:first-child'\)/);
});

test('the carriers line is restored truthfully: no carrier names, counts or ratings numbers', () => {
  const cred = read('index.html').match(/<section class="h-cred"[^]*?<\/section>/)[0];
  assert.match(cred, /<li><b>Top-rated insurance carriers<\/b><span>Matt compares plans from multiple top-rated insurance carriers<\/span><\/li>/);
  assert.doesNotMatch(words(cred), /\d+\+? (?:carriers|insurers)|A\+\+?|AM Best|rated [A-Z]/);
});

test('motion stays on the compositor: no layout properties animate, and /price/ internals are untouched', () => {
  const all = motionCss + brand + read('home.css');
  assert.doesNotMatch(all, /transition:[^;}]*\b(?:top|left|right|bottom|margin|padding|height|width)\b/);
  assert.doesNotMatch(read('home-motion.js'), /\.house\b|\.hand\b|\.windows\b|\[data-in\]/);
  for (const q of ['.house', '.hand', '.windows', '[data-in]']) assert.ok(motionJs.match(/const SKIP = '([^']+)'/)[1].includes(q), q);
  assert.doesNotMatch(read('price/index.html'), /f-gold|mo-timeline|mo-rail/);
  assert.match(read('quote-submit.js'), /ENABLED\s*=\s*false/);
});
