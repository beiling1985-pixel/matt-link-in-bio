// The home page steers phone visitors to the 30-second price check: one dominant button above the fold, a persuasive
// order (problem, what you get, three steps, who Matt is, questions, then a last call to action) and a price button
// after each persuasive block. Every new price button carries a first-party analytics tag that agency-privacy.js accepts.
const test = require('node:test');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const read = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '../..', f), 'utf8');
const { html, part, words } = require('./home-guard.cjs');
const main = part(/<main id="main">[^]*<\/main>/g);
const PRICE = 'Get my price in 30 seconds';

test('the hero leads with one dominant price button, before any other action', () => {
  const hero = part(/<section class="f-hero"[^]*?<\/section>/g);
  const first = hero.match(/<a\b[^>]*>[^<]*<\/a>/)[0];
  assert.match(first, /^<a class="f-btn f-gold" data-cta="hero-price" href="price\/">Get my price in 30 seconds<\/a>$/);
  assert.equal((hero.match(/class="f-btn f-(?:light|gold|dark)\b/g) || []).length, 1, 'only one solid button in the hero');
  // The value proposition sits above the button, so both fit on the first phone screen.
  assert.ok(hero.indexOf('<h1') < hero.indexOf('<p data-mo') && hero.indexOf('<p data-mo') < hero.indexOf('hero-price'));
  assert.match(words(hero), /From Matt Beiling, a licensed agent in Medina, Ohio/);
});

test('sections follow the persuasive order and end with a price button after the questions', () => {
  const order = [...main.matchAll(/<section class="([\w-]+)/g)].map(m => m[1]);
  const at = name => { const i = order.indexOf(name); assert.ok(i >= 0, name); return i; };
  // problem -> what you get (prices, two ways, four kinds) -> three steps (inside the walk) -> who Matt is -> FAQ -> CTA
  assert.ok(at('h-why') < at('h-cost') && at('h-cost') < at('h-ways') && at('h-ways') < at('h-walk'));
  assert.ok(at('h-walk') < at('h-cred') && at('h-cred') < at('h-letter') && at('h-letter') < at('h-ask'));
  assert.equal(at('h-close'), at('h-ask') + 1, 'the last call to action comes right after the questions');
  const walk = part(/<section class="h-walk"[^]*?<\/section>/g);
  assert.ok(walk.indexOf('class="h-cards"') < walk.indexOf('class="h-steps"') && walk.indexOf('class="h-steps"') < walk.indexOf('class="h-end"'));
  assert.equal((walk.match(/<li data-stop=/g) || []).length, 3, 'how simple it is: three steps');
});

test('each persuasive block hands off to the price check, and every new button is tagged for analytics', () => {
  const tags = { 'hero-price': /f-hero/, 'cost-price': /h-cost/, 'steps-price': /h-walk/, 'matt-price': /h-letter/, 'final-price': /h-close/ };
  for (const [tag, where] of Object.entries(tags)) {
    const link = main.match(new RegExp(`<a [^>]*data-cta="${tag}"[^>]*>([^<]*)</a>`));
    assert.ok(link, tag);
    assert.match(link[0], /href="price\/"/, tag);
    assert.equal(link[1], PRICE, tag);
    // agency-privacy.js only forwards tags of this shape.
    assert.match(tag, /^[a-z][-a-z0-9]{0,48}$/);
    const opens = [...main.slice(0, main.indexOf(link[0])).matchAll(/<(?:section|div) class="((?:hero )?[hf]-[\w-]+)/g)].map(m => m[1]);
    const block = opens.filter(c => /^(?:f-hero|h-why|h-cost|h-ways|h-walk|h-cred|h-letter|h-expect|h-ask|h-close|h-states|h-next)$/.test(c)).at(-1);
    assert.match(block, where, tag + ' sits in its block');
  }
  const dataCta = [...html.matchAll(/data-cta="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(dataCta.filter(t => t.endsWith('-price'))).size, dataCta.filter(t => t.endsWith('-price')).length, 'price tags are unique');
  for (const kept of ['header-call', 'hero-call', 'text', 'call', 'book', 'bar-call', 'bar-text', 'bar-price']) assert.ok(dataCta.includes(kept), kept);
  // The problem block points down to the prices, and the closing block offers a text as the softer option.
  assert.match(part(/<section class="h-why"[^]*?<\/section>/g), /<a class="h-down" href="#cost">See what it costs<\/a>/);
  assert.match(part(/<section class="h-close"[^]*?<\/section>/g), /data-cta="final-text" href="sms:\+14704703871\?body=Hi%20Beiling%20Agency%2C%20/);
});

test('the problem block stays factual: no invented numbers, reviews or urgency', () => {
  const why = words(part(/<section class="h-why"[^]*?<\/section>/g)), close = words(part(/<section class="h-close"[^]*?<\/section>/g));
  for (const text of [why, close]) {
    assert.doesNotMatch(text, /\d+%|\bstars?\b|review|testimonial|limited|today only|act now|hurry|spots? left|carriers? \d|\d+ carriers/i);
  }
  assert.match(why, /pays your family, not the bank/);
  assert.match(html, /href="learn\/does-work-life-insurance-cover-mortgage\.html"/);
});

test('the sticky Call, Text and My price bar is untouched and nothing new is pinned over it', () => {
  const bar = part(/<div class="bar bar3 up" role="group" aria-label="Reach our team">[^]*?<\/div>/g);
  assert.deepEqual([...bar.matchAll(/data-cta="([^"]+)"[^>]*>([^<]+)</g)].map(m => [m[1], m[2]]), [['bar-call', 'Call'], ['bar-text', 'Text'], ['bar-price', 'My price']]);
  const home = read('home.css'), cue = read('motion.css').match(/\(8\) Attention cue[^]*?\n\}\n/)[0];
  for (const block of [home.match(/\/\* Conversion path[^]*?@media\(max-width:359px\)/)[0], cue]) {
    assert.doesNotMatch(block, /position:(?:fixed|sticky)|z-index/, 'new pieces never sit above the bar');
  }
  // The bar still appears once the hero button scrolls away.
  assert.match(read('site.js'), /first = \$\('\.hero \.go/);
});

test('new links keep 44px tap targets', () => {
  const home = read('home.css');
  for (const sel of ['.h-why-list a,.h-first a', '.h-down', '.h-hero .h-cta']) {
    const rule = home.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}'));
    assert.ok(rule, sel);
    const h = Number(rule[1].match(/min-height:(\d+)px/)?.[1]);
    assert.ok(h >= 44, sel + ' is ' + h + 'px');
  }
});

test('metro local pages lead with the price check and keep texting one tap away', () => {
  const fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '../..');
  const pages = fs.readdirSync(path.join(root, 'local'), { withFileTypes: true }).filter(d => d.isDirectory())
    .map(d => `local/${d.name}/index.html`).filter(f => read(f).includes('<nav class="quote-options"'));
  assert.ok(pages.length >= 25, 'metro pages found');
  for (const f of pages) {
    const intro = read(f).match(/<div class="intro">[^]*?<\/nav><\/div>/)[0];
    assert.equal((intro.match(/class="go\b/g) || []).length, 1, f);
    assert.match(intro, /<a class="go press" data-cta="local-price" href="\.\.\/\.\.\/price\/">Get my price in 30 seconds<\/a>/, f);
    assert.match(intro, /<nav class="quote-options" aria-label="Coverage options"><a data-cta="text" href="sms:\+14704703871\?body=Hi%20Beiling%20Agency%2C%20[^"]+">Text for a quote<\/a>/, f);
    assert.match(intro, /data-cta="call" href="tel:\+14704703871"/, f);
  }
});

test('the attention cue plays once per price button, after its entrance, and never with reduced motion or on /price/', () => {
  const css = read('motion.css'), js = read('motion.js');
  const cue = css.match(/\(8\) Attention cue[^]*?\n\}\n/)[0];
  assert.match(cue, /@media screen and \(prefers-reduced-motion:no-preference\)/);
  assert.doesNotMatch(cue, /infinite|alternate/);
  assert.equal((cue.match(/ 1 both/g) || []).length, 2, 'both the sheen and the lift run exactly once');
  assert.match(read('home.css'), /\.fx \.h-hero \.h-cta\{--mo-cue-d:1\.7s\}/);

  const make = (name, inPrice = false) => {
    const classes = new Set(), on = {};
    return { name, classes, on, classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) },
      closest: q => (inPrice ? null : q.includes('.bar') && name === 'bar' ? {} : null), addEventListener: (k, f) => (on[k] = f) };
  };
  const run = ({ reduce = false, house = false, buttons }) => {
    const observers = [];
    const page = {
      innerHeight: 800, innerWidth: 390, matchMedia: q => ({ matches: q.includes('reduce') ? reduce : false, addEventListener() {} }),
      document: {
        querySelector: q => (q === '#tool' && house ? {} : null), documentElement: make('root'),
        querySelectorAll: q => (q === js.match(/const CUE = '([^']+)'/)[1] ? buttons : []), addEventListener() {}
      },
      addEventListener() {}, setTimeout() {}, requestAnimationFrame() {},
      IntersectionObserver: class { constructor(cb, opts) { this.cb = cb; this.opts = opts; this.seen = new Set(); observers.push(this); } observe(el) { this.seen.add(el); } unobserve(el) { this.seen.delete(el); } disconnect() {} }
    };
    page.window = page;
    runInNewContext(js, page);
    return observers.find(o => o.opts?.threshold === .75);
  };
  const hero = make('hero'), bar = make('bar');
  const seen = run({ buttons: [hero, bar] });
  assert.deepEqual([...seen.seen], [hero], 'buttons in the bar are skipped');
  seen.cb([{ target: hero, isIntersecting: true }]);
  assert.ok(hero.classes.has('mo-cue'));
  assert.equal(seen.seen.size, 0, 'never observed again, so it never repeats');
  hero.on.animationend({ target: hero, animationName: 'mo-cue-lift' });
  assert.ok(!hero.classes.has('mo-cue'));
  assert.equal(run({ reduce: true, buttons: [make('a')] }), undefined);
  assert.equal(run({ house: true, buttons: [make('a')] }), undefined);
});
