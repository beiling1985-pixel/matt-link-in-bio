const test = require('node:test');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const read = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '../..', f), 'utf8');
const html = read('index.html'), css = read('site.css');
function visit({ reduce = false, data, observe = true } = {}) {
  const events = {}, frames = [], classes = [], notes = { hidden: true, append: el => notes.item = el };
  const link = {}, strip = { style: {}, getBoundingClientRect: () => ({ top: 400 - page.scrollY, height: 100 }) };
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
  for (const detail of ['NPN 20440165', 'OH, GA, NC, SC, TN, KY, IN, MI, WI, TX', 'Multiple top-rated carriers',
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
