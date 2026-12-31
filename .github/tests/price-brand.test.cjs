// December 31 phone quote path: the /price/ page where people decide shares the site's type (Fraunces + DM Sans)
// and brass main button, never scrolls sideways on a phone, and its texting copy goes to the team, not "Text Matt".
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '../..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const css = read('site.css'), page = read('price/index.html');

test('the price page loads the brand fonts instead of Mona Sans', () => {
  assert.ok(!page.includes('mona-sans.woff2'), 'no Mona Sans preload on /price/');
  for (const font of ['Fraunces_400Regular.woff', 'DMSans_400Regular.woff', 'DMSans_700Bold.woff'])
    assert.match(page, new RegExp('<link rel="preload" href="assets/' + font.replace('.', '\\.') + '" as="font" type="font/woff" crossorigin>'));
  assert.ok(!/Mona/.test(page), 'no inline Mona font on /price/');
  assert.match(css, /html:has\(#tool\) :is\(h1,h2\)[^{]*\{font-family:Display,Georgia,serif;font-weight:400/);
  assert.match(css, /html:has\(#tool\) \.price\{font-family:Display,Georgia,serif;font-weight:400/);
  assert.match(css, /html:has\(#tool\) body[^{]*\{font-family:Tool,/);
  // Tool maps the estimator's in-between weights to the right DM Sans file instead of faking bold.
  assert.match(css, /@font-face\{font-family:Tool;[^}]*font-weight:100 599;src:url\('assets\/DMSans_400Regular\.woff'\)/);
  assert.match(css, /@font-face\{font-family:Tool;[^}]*font-weight:600 1000;src:url\('assets\/DMSans_700Bold\.woff'\)/);
});

test('other pages keep their type rules exactly as before', () => {
  assert.match(css, /html:not\(:has\(#tool\)\) body,html:not\(:has\(#tool\)\) dialog\.ba-contact\{font-family:Body,/);
  assert.match(css, /html:not\(:has\(#tool\)\) :is\(h1,h2\),html:not\(:has\(#tool\)\) \.ba-contact h2\{font-family:Display,Georgia,serif/);
});

test('form fields use DM Sans everywhere', () => {
  assert.match(css, /html :is\(\.field input,\.field select,\.fill input,\.pick select,\.dial input,\.d-find input,\.hand textarea\)\{font-family:Body,/);
});

test('brass marks the one main action on the price page, and a disabled Next stays grey', () => {
  const brass = 'background:linear-gradient(180deg,#f6d595,#e6b768 55%,#c8913f);color:#102f2a';
  assert.ok(css.includes('html:has(#tool) .go:not(:disabled),html:has(#tool) .ba-next .ba-btn-primary{border-color:transparent;' + brass));
  assert.ok(css.includes(' html:has(#tool) .ba-next [data-ba=book]{border-color:transparent;' + brass), 'Book is the brass button on computers');
  assert.match(css, /@media not all and \(pointer:coarse\)\{\n html:has\(#tool\) \.ba-next \.ba-btn-primary\{border-color:transparent;background:none;box-shadow:none;color:inherit\}/);
  assert.match(page, /#next:disabled\{background:#e3e9e6;color:#5d6e66/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{html:has\(#tool\) :is\(\.go,\.ba-next \.ba-btn-primary,\.ba-next \[data-ba=book\]\)\{transition:none\}/);
});

test('the quote panel cannot widen a phone screen', () => {
  // Its photo grows while it fades in and drifts with the scroll; the panel clips it so iPhones never zoom out.
  assert.match(css, /\.ask\{background:var\(--lamp\);[^}]*overflow:clip\}/);
});

test('texting copy goes to the team', () => {
  assert.match(page, /id="smsSend"[^>]*>Text us my numbers<\/a>/);
  assert.ok(!/Text Matt|Hi Matt/.test(page));
  const submit = read('quote-submit.js');
  assert.ok(!/'Text Matt'|Hi Matt/.test(submit));
  assert.match(submit, /ENABLED = false/);
});

test('the intro does not promise a fixed number of taps', () => {
  assert.match(page, /<p>A few quick taps, then your monthly price\./);
});
