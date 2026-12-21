// Run with node --test .github/tests/homeowners.test.cjs. No network or message handlers.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync, statSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const path = file => join(__dirname, '../..', file);
const cache = new Map();
function read(file) {
  if (!cache.has(file)) cache.set(file, readFileSync(path(file), 'utf8'));
  return cache.get(file);
}
const pagesHost = new URL('matt-link-in-bio/', 'https://beiling1985-pixel.github.io/').href;
const customHost = 'https://beilingagency.com/';
const host = existsSync(path('CNAME')) ? customHost : pagesHost;
const number = '+14704703871';
const files = ['index.html', 'mortgage-protection.html', 'home-payment-planner.html',
  'family-life-insurance.html', 'policy-review.html', 'matt-beiling.html', 'mortgage-protection-vs-pmi.html'];
const worksheets = ['emergency-binder.html', 'mortgage-payoff.html', 'beneficiary-organizer.html', 'annual-coverage-review.html'];
const family = ['family-protection.html', ...worksheets];
const ad = 'family-price.html';
const ohio = 'ohio.html';
const upgrades = [...files, ad, ohio];
const guides = [...files, 'free-resources.html', ...family];
const sitemap = Array.from(read('sitemap.xml').matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g), m => m[1]);

// Static site, no HTML or browser package required. Keep entire JSON-LD blocks
// together, regardless of line breaks, attribute order or the shape of @graph.
function attributes(source) {
  return Object.fromEntries(Array.from(source.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g),
    ([, key, double, single, bare]) => [key.toLowerCase(), double ?? single ?? bare ?? '']));
}
function blocks(html, tag) {
  const re = new RegExp('<' + tag + '\\b([^>]*)>([\\s\\S]*?)<\\/' + tag + '\\s*>', 'gi');
  return Array.from(html.matchAll(re), ([, attrs, body]) => ({ ...attributes(attrs), body }));
}
function schema(html) {
  return blocks(html, 'script').filter(s => s.type === 'application/ld+json')
    .flatMap(s => JSON.parse(s.body)).flatMap(s => s['@graph'] || s);
}
const clean = html => html.replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<(script|style)\b([^>]*)>[\s\S]*?<\/\1>/gi, '<$1$2></$1>');
const text = html => clean(html).replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();
const hasClass = (node, cls) => node.class?.split(/\s+/).includes(cls);
const voidTags = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));

// Track ancestors for privacy masking and the one inert portrait placeholder.
// Other links inside templates must resolve normally.
function elements(html) {
  const parents = [], result = [];
  for (const [, close, name, attrs] of clean(html).matchAll(/<(\/?)([\w-]+)\b([^>]*)>/g)) {
    const tag = name.toLowerCase();
    if (close) {
      const i = parents.findLastIndex(p => p.tag === tag);
      if (i >= 0) parents.length = i;
      continue;
    }
    const el = { ...attributes(attrs), tag, parents: [...parents] };
    result.push(el);
    if (!voidTags.has(tag) && !attrs.endsWith('/')) parents.push(el);
  }
  return result;
}
const isPortrait = el => {
  const figure = el.parents.at(-2);
  return el.tag === 'img' && el.src === 'matt-hero.jpg' &&
    el.parents.at(-1)?.tag === 'template' && figure?.tag === 'figure' &&
    hasClass(figure, 'hero-photo') && 'hidden' in figure;
};
function checkLink(file, link) {
  assert.ok(link && !link.includes('\\'), file + ' invalid URL ' + link);
  const url = new URL(link.replaceAll('&amp;', '&'), host + file);
  if (['tel:', 'sms:'].includes(url.protocol)) return;
  assert.equal(url.protocol, 'https:', link);
  if (!url.href.startsWith(host)) {
    assert.match(link, /^https:\/\//, link);
    assert.ok(!url.href.startsWith(host === pagesHost ? customHost : pagesHost), link);
    return;
  }
  let dest = decodeURIComponent(url.href.slice(host.length).split(/[?#]/)[0]);
  if (!dest || dest.endsWith('/')) dest += 'index.html';
  assert.doesNotMatch(dest, /(?:^|\/)\.\.(?:\/|$)|[\\:]/, link);
  assert.ok(cache.has(dest) || (existsSync(path(dest)) && statSync(path(dest)).isFile()), file + ' missing ' + link);
  if (url.hash) {
    const fragment = decodeURIComponent(url.hash.slice(1));
    assert.ok(read(dest).includes('id="' + fragment + '"'), file + ' missing anchor ' + link);
  }
}

for (const file of [...guides, ad, ohio]) {
  const page = read(file);
  const tags = elements(page);
  const anchors = blocks(page, 'a');
  const tracked = upgrades.includes(file);
  const meta = name => tags.find(t => t.tag === 'meta' && (t.property === name || t.name === name))?.content;

  test(file + ' has the right publication status, agency identity and working links', () => {
    const canonical = host + (file === 'index.html' ? '' : file === ad ? 'family-life-insurance.html' : file);
    const graph = schema(page);
    if (file !== ad) {
      const agency = graph.find(x => x['@type'] === 'InsuranceAgency');
      assert.equal(agency?.telephone, number);
      if (tracked) {
        assert.deepEqual(agency.areaServed, { '@type': 'State', name: 'Ohio' });
        for (const topic of ['Family life insurance', 'Mortgage protection insurance',
          'Term life insurance', 'Living benefits life insurance']) assert.ok(agency.knowsAbout.includes(topic));
      }
      // Ohio publishes a standalone InsuranceAgency object.
      if (file === ohio) assert.equal(agency.url, canonical);
      else assert.equal(graph.find(x => x['@type'] === 'WebPage')?.url, canonical);
      assert.ok(sitemap.includes(canonical), canonical + ' is missing from sitemap.xml');
      assert.doesNotMatch(meta('robots') || '', /\bnoindex\b/i);
    } else {
      assert.match(meta('robots'), /\bnoindex\b/i);
      assert.ok(!sitemap.includes(host + ad));
      assert.ok(!tags.some(t => t.tag === 'nav' && t.parents.some(p => p.tag === 'header')));
    }
    assert.equal(tags.find(t => t.tag === 'link' && t.rel === 'canonical')?.href, canonical);
    assert.equal(meta('og:url'), canonical);
    assert.equal(tags.filter(t => t.tag === 'h1').length, 1);
    const image = meta('og:image');
    assert.ok(image.startsWith(host));
    checkLink(file, image);
    assert.ok(!page.includes(host === pagesHost ? customHost : pagesHost), 'Mixed publication domains');
    if (tracked) {
      assert.doesNotMatch(page, /aggregateRating|priceRange|guaranteed approval/i);
      const badges = tags.filter(t => hasClass(t, 'rating'));
      assert.ok(badges.every(b => 'hidden' in b), 'A sample rating must never be visible');
      const slots = tags.filter(t => hasClass(t, 'hero-photo'));
      for (const slot of slots) {
        assert.ok('hidden' in slot && tags.some(t => isPortrait(t) && t.parents.includes(slot)));
      }
    }
    if (guides.includes(file)) {
      const menu = blocks(page, 'nav').find(n => n.id === 'nav')?.body;
      assert.ok(menu?.includes('family-protection.html'));
      assert.ok(menu.includes('home-payment-planner.html') && !menu.includes('careers.html'));
    }
    for (const el of tags) {
      if ('href' in el) checkLink(file, el.href);
      if ('src' in el && !isPortrait(el)) checkLink(file, el.src);
    }
  });

  test(file + ' protects private entries and limits network connections', () => {
    const policy = tags.find(t => t['http-equiv']?.toLowerCase() === 'content-security-policy')?.content;
    assert.ok(policy);
    const directives = policy.split(';').map(s => s.trim().split(/\s+/));
    for (const directive of ['form-action','object-src','base-uri']) {
      assert.deepEqual(directives.filter(d => d[0] === directive), [[directive, "'none'"]]);
    }
    assert.deepEqual(directives.filter(d => d[0] === 'connect-src'),
      [['connect-src', tracked ? 'https://*.clarity.ms' : "'none'"]]);
    for (const el of tags) {
      assert.notEqual(el.tag, 'iframe');
      assert.ok(!('action' in el) && !('formaction' in el));
      if ('src' in el) assert.doesNotMatch(el.src, /^(?:[a-z]+:|\/\/)/i);
      if (el.tag === 'form') assert.equal(file, ohio);
      if (tracked && (['input', 'textarea', 'select', 'output'].includes(el.tag) ||
        ['r-amt','r-len','quick-total','total','equation','gap-result'].includes(el.id))) {
        assert.ok([...el.parents, el].some(p => p['data-clarity-mask'] === 'true'),
          'Missing analytics mask for ' + (el.id || el.name || el.type));
      }
    }
    if (file === ohio) {
      const forms = tags.filter(t => t.tag === 'form');
      assert.equal(forms.length, 1);
      assert.ok('hidden' in forms[0] && 'inert' in forms[0] && forms[0].id === 'leadForm');
      for (const field of tags.filter(t => ['input','textarea','select'].includes(t.tag) || t.type === 'submit')) {
        assert.ok(field.parents.includes(forms[0]) && field.parents.some(t => t.tag === 'fieldset' && 'disabled' in t));
      }
      assert.doesNotMatch(page, /icl-agent-api\.onrender\.com|\/v1\/leads|fetch\s*\(|\.submit\s*\(|new FormData|330-646-6704/);
      assert.match(text(page.replace(/<form\b[\s\S]*?<\/form>/i, '')), /Consent is not a condition of any purchase/);
    }
    const scripts = blocks(page, 'script');
    if (tracked) {
      assert.equal(scripts.filter(s => s.src === 'agency-privacy.js' && 'defer' in s).length, 1);
      const hooks = scripts.filter(s => /\bvar\s+CLARITY_ID\s*=\s*['"][a-z0-9]*['"]/i.test(s.body));
      assert.equal(hooks.length, 1);
      assert.match(hooks[0].body, /addEventListener\(['"]click['"]/);
      assert.match(hooks[0].body, /clarity\(['"]event['"]/);
      assert.doesNotMatch(page, /clarity\.ms\/tag\/|sendBeacon|XMLHttpRequest|fetch\s*\(/);
    } else {
      assert.doesNotMatch(page, /CLARITY_ID|clarity\.ms|agency-privacy\.js/);
    }
  });

  test(file + ' keeps contact drafts general, uses the correct phone and displays disclosures', () => {
    const phone = anchors.filter(a => /^(tel|sms):/i.test(a.href));
    const texts = phone.filter(a => a.href.startsWith('sms:'));
    if (file === 'free-resources.html') {
      assert.doesNotMatch(page, /sms:|<textarea|<input(?! type="checkbox")/);
      assert.match(page, /href="tel:\+14704703871"/);
      return;
    }
    assert.match(text(page), /Reply STOP to stop texts/);
    assert.match(text(page), /AI assistant/);
    assert.ok(phone.length >= 3);
    for (const a of phone) {
      const url = new URL(a.href);
      assert.equal(url.pathname, number);
      if (url.protocol === 'tel:') assert.equal(a.href, 'tel:' + number);
      if (tracked) assert.ok(a['data-cta'], 'Missing contact location on ' + a.href);
    }
    assert.ok(texts.length);
    const draft = a => {
      const url = new URL(a.href.replaceAll('&amp;', '&'));
      assert.deepEqual([...url.searchParams.keys()], ['body']);
      assert.equal(url.hash, '');
      return url.searchParams.get('body');
    };
    if (family.includes(file)) {
      const preview = page.match(/class="preview-sms"[^>]*>([^<]+)</)[1];
      assert.equal(texts.length, 1);
      assert.equal(draft(texts[0]), preview);
      assert.match(preview, /schedule a life insurance review/);
      assert.doesNotMatch(preview, /\d|\$/);
      assert.ok(page.includes('id="request"') && page.includes('id="zone"'));
      return;
    }
    for (const a of texts) {
      const msg = draft(a);
      assert.equal(text(a.body), 'Check my price');
      assert.doesNotMatch(msg, /[\d$\n]|medical|health|diagnos|policy number/i);
      if (a['data-cta'] === 'planner' && msg === 'Hi Matt, I used the family planner on your site. Can you check my price?') continue;
      assert.match(msg, /^Hi Matt, I'd like to check my price for [^?]+\.$/);
    }
    assert.ok(anchors.some(a => a.href === 'privacy.html'));
    assert.ok(anchors.some(a => text(a.body) === 'Verify licensing'));
    assert.ok(tags.some(t => t.tag === 'nav' && hasClass(t, 'dock')));
    if (file === ohio) return;
    const questions = tags.filter(el => 'data-message' in el).map(el => el['data-message']);
    assert.equal(questions.length, 3);
    assert.match(questions[1], /keep this on text/i);
    assert.match(questions[2], /talk by phone/i);
    for (const msg of questions) assert.doesNotMatch(msg, /[0-9$]/);
    const fallback = texts.find(a => a['data-cta'] === 'band');
    assert.equal(draft(fallback), questions[0]);
    assert.equal(text(blocks(page, 'p').find(p => hasClass(p, 'draft')).body), questions[0]);
  });

  if (tracked && file !== ad) test(file + ' publishes only the questions and answers on the page', () => {
    const faqs = schema(page).filter(n => n['@type'] === 'FAQPage');
    assert.equal(faqs.length, 1);
    const visible = blocks(page, 'details').map(d => ({
      name: text(blocks(d.body, 'summary')[0].body),
      answer: text(d.body.replace(/<summary\b[\s\S]*?<\/summary>/i, ''))
    }));
    assert.ok(visible.length);
    const published = faqs[0].mainEntity.map(q => {
      assert.equal(q['@type'], 'Question');
      assert.equal(q.acceptedAnswer['@type'], 'Answer');
      return { name: q.name, answer: q.acceptedAnswer.text };
    });
    assert.deepEqual(published, visible);
  });
}

// Use an offline DOM stub. A script insertion is recorded, never executed.
function visit({ choice, id = 'demo123', gpc = false, search = '', hash = '', blocked = false } = {}) {
  const scripts = [], controls = [];
  const location = { search, hash, reload() { this.reloaded = true; } };
  const element = tag => ({
    tag, setAttribute() {}, focus() {}, querySelector() { return this; },
    addEventListener(type, fn) { this[type] = fn; }
  });
  const context = {
    CLARITY_ID: id, location, URLSearchParams, navigator: { globalPrivacyControl: gpc },
    localStorage: {
      getItem() { if (blocked) throw new Error('No storage'); return choice; },
      setItem(key, value) { if (blocked) throw new Error('No storage'); choice = value; }
    },
    document: {
      createElement: element,
      querySelector: sel => sel === 'footer' ? { before(...nodes) { controls.push(...nodes); } } : null,
      head: { appendChild(node) { assert.equal(node.tag, 'script'); scripts.push(node.src); } }
    },
    addEventListener() {}
  };
  context.window = context;
  runInNewContext(read('agency-privacy.js'), context, { filename: 'agency-privacy.js', timeout: 1000 });
  return {
    scripts, location, controls, choice: () => choice,
    events: () => Array.from(context.clarity?.q || [], args => JSON.parse(JSON.stringify([...args]))),
    click(pref) { controls[0].click({ target: { closest: () => ({ dataset: { pref } }) } }); }
  };
}

test('Clarity requires an affirmative choice, keeps ad storage off and honors withdrawal', () => {
  const expected = ['https://www.clarity.ms/tag/demo123'];
  const initial = visit();
  assert.deepEqual(initial.scripts, []);
  assert.deepEqual(initial.events(), []);
  assert.equal(initial.controls[0].hidden, false);
  initial.click('deny');
  assert.equal(initial.choice(), 'deny');
  assert.deepEqual(initial.scripts, []);
  initial.controls[1].click();
  initial.click('allow');
  assert.equal(initial.choice(), 'allow');
  assert.deepEqual(initial.scripts, expected);
  assert.deepEqual(initial.events(), [['consentv2', { ad_Storage:'denied', analytics_Storage:'granted' }]]);
  initial.controls[1].click();
  initial.click('deny');
  assert.equal(initial.choice(), 'deny');
  assert.equal(initial.location.reloaded, true);
  assert.deepEqual(initial.events().at(-1), ['consentv2', { ad_Storage:'denied', analytics_Storage:'denied' }]);
  assert.deepEqual(visit({ choice:'allow', search:'?utm_source=google' }).scripts, expected);
  assert.ok(elements(read('privacy.html')).some(el => el.id === 'analytics'));
});

test('analytics stays off without a valid project, for GPC and on private URLs', () => {
  for (const opts of [
    { id:'' }, { id:'invalid/id' }, { gpc:true }, { blocked:true },
    { choice:'deny' }, { choice:'unknown' }, { hash:'#private' },
    { search:'?utm_source=unknown' }, { search:'?utm_source=google&name=private' }
  ]) {
    const state = visit({ choice:'allow', ...opts });
    assert.deepEqual(state.scripts, [], JSON.stringify(opts));
    assert.deepEqual(state.events(), []);
  }
});

test('Clarity receives the action and public location, never the contents of a message or form', () => {
  const projects = new Set();
  for (const file of upgrades) {
    const snippet = blocks(read(file), 'script').find(s => /\bvar\s+CLARITY_ID\b/.test(s.body));
    const events = [];
    let click;
    const context = {
      document: {
        addEventListener(event, fn) { if (event === 'click') click = fn; },
        getElementById() { return null; }
      }
    };
    context.window = context;
    runInNewContext(snippet.body, context, { filename: file, timeout: 1000 });
    projects.add(context.CLARITY_ID);
    const invoke = href => click({ target: { closest: () => ({ href, dataset: { cta: 'hero' }, value: 'private' }) } });
    // No project loaded yet. This must be a no-op, not a queued event.
    invoke('sms:' + number + '?body=private');
    assert.equal(context.clarity, undefined);
    context.clarity = (...args) => events.push(args);
    for (const href of ['sms:' + number + '?body=private','tel:' + number,'#contact']) invoke(href);
    assert.deepEqual(events, [['event','text_hero'],['event','call_hero'],['event','cta_hero']], file);
  }
  assert.equal(projects.size, 1);
});

test('only the inactive hero portrait can refer to a missing image', () => {
  const fixture = '<figure class="hero-photo" hidden><template><img src="matt-hero.jpg"></template></figure>';
  const accepts = html => isPortrait(elements(html).find(t => t.tag === 'img'));
  assert.ok(accepts(fixture));
  for (const invalid of [
    fixture.replace(' hidden', ''), fixture.replace('hero-photo', 'other'),
    fixture.replace('<template>', ''), fixture.replace('matt-hero.jpg', 'missing.jpg')
  ]) assert.ok(!accepts(invalid));
});

test('the fixed illustration matches the published example', () => {
  const html = read('mortgage-protection.html');
  assert.equal((html.match(/class="pane filled"/g) || []).length, 12);
  assert.equal((html.match(/class="pane(?: filled)?"/g) || []).length, 24);
  assert.ok(html.includes('$19,200') && html.includes('$1,600 a month'));
  assert.deepEqual([...html.matchAll(/data-period="(\d+)"/g)].map(m => Number(m[1])), [6, 12, 24]);
});


test('will paths remain available without scripts and keep document details off this site', () => {
  const guide = read('free-resources.html');
  for (const id of ['start', 'revise', 'other']) {
    assert.ok(guide.includes('data-choice="' + id + '" aria-controls="' + id + '"'));
    assert.ok(guide.includes('<article id="' + id + '">'));
  }
  assert.ok(guide.includes('https://www.freewill.com/products/will'));
  assert.ok(guide.includes('https://help.freewill.com/article/76-will-trusts-faq'));
  assert.ok(guide.includes('https://www.usa.gov/legal-aid'));
  assert.match(guide, /doesn’t collect, prepare or edit legal documents/);
  for (const [link] of guide.matchAll(/<a href="https:[^>]+>/g)) {
    if (/freewill|usa\.gov|lsc\.gov/.test(link)) assert.match(link, /rel="noreferrer"/);
  }
});

test('the planner uses only a public month preset, never a household budget in a link', () => {
  const planner = read('home-payment-planner.html');
  const script = read('home-payment-planner.js');
  assert.doesNotMatch(planner.match(/class="draft"[^>]*>([^<]+)/)[1], /a year|\$|[0-9]/i);
  assert.ok(planner.includes('id="quick-total"'));
  assert.doesNotMatch(script, /localStorage|sessionStorage|fetch\(|XMLHttpRequest|\.href\s*=|\.hash\s*=/);
  assert.ok(read('homeowners.js').includes("url.hash = 'months-' + months"));
});

test('six resources have a route to an optional review and a printable fallback', () => {
  const hub = read(family[0]);
  const booklet = readFileSync(path('family-protection-kit.pdf'));
  assert.equal(booklet.subarray(0, 5).toString(), '%PDF-');
  for (const file of [...worksheets, 'home-payment-planner.html', 'free-resources.html']) {
    assert.ok(hub.includes('href="' + file + '"'));
    const page = read(file);
    if (worksheets.includes(file)) {
      assert.match(page, /href="#request"/);
      assert.match(page, /href="family-protection-kit.pdf" download/);
      assert.match(page, /class="[^"]*\bprint-sheet\b[^"]*"/);
      assert.equal((page.match(/class="fill"/g) || []).length, 9);
    } else {
      assert.match(page, /href="family-protection.html#from-(planner|will)"/);
    }
  }
  assert.doesNotMatch(read('family-kit.js'), /fetch\(|localStorage|sessionStorage|sendBeacon|XMLHttpRequest|window\.open/);
});

test('payoff math uses cents and clears stale or invalid results', () => {
  const amounts = [0, 1, 2, 3].map(() => ({ value: '', setAttribute() {}, labels: [{textContent: 'Amount'}] }));
  const fields = { 'item-20': {}, 'item-21': {} };
  const events = {};
  const pad = {
    querySelectorAll() { return amounts; },
    querySelector() { return { addEventListener() {} }; },
    addEventListener(key, cb) { events[key] = cb; }
  };
  runInNewContext(read('family-kit.js'), {
    document: { querySelector: () => null, getElementById: id => id === 'worksheet' ? pad : fields[id] || { addEventListener() {} } },
    window: { addEventListener() {} }
  });
  assert.equal(fields['item-21'].textContent, '—');
  amounts[0].value = '$240,000.03';
  amounts[1].value = '200000.01';
  amounts[3].value = '250.02';
  events.input();
  assert.equal(fields['item-21'].textContent, '$39,750.00');
  amounts[2].value = '40000';
  events.input();
  assert.equal(fields['item-21'].textContent, '$0.00');
  for (const invalid of ['1,00', '-20', '123.444', '1e4', '0000000000']) {
    amounts[2].value = invalid;
    events.input();
    assert.equal(fields['item-20'].textContent, '—');
    assert.equal(fields['item-21'].textContent, '—');
  }
});

test('agency identity, people, links and public previews stay consistent', () => {
  const pages = guides;
  const names = new Set();
  for (const file of pages) {
    const html = read(file);
    const graph = schema(html);
    const tags = elements(html);
    const web = graph.find(n => n['@type'] === 'WebPage');
    const agency = graph.find(n => n['@type'] === 'InsuranceAgency');
    const person = graph.find(n => n['@type'] === 'Person');
    assert.equal(agency.employee['@id'], person['@id']);
    assert.equal(person.url, host + 'matt-beiling.html');
    assert.equal(web.publisher['@id'], agency['@id']);
    assert.ok(!names.has(web.name));
    names.add(web.name);
    assert.equal(tags.find(t => t.tag === 'meta' && t.name === 'robots')?.content, 'index,follow,max-image-preview:large');
    assert.ok(html.includes('href="matt-beiling.html"') && html.includes('href="mortgage-protection-vs-pmi.html"'));
    assert.equal(graph.find(n => n['@type'] === 'ImageObject').url, tags.find(t => t.property === 'og:image')?.content);
    assert.doesNotMatch(html,/aggregateRating|priceRange|Iowa|guaranteed approval/i);
  }
  assert.match(read('index.html'),/google-site-verification/);
  assert.doesNotMatch(read('find.js'),/sendBeacon|XMLHttpRequest|fetch\(|localStorage|sessionStorage/);
});

test('Google text fallback stays aligned with every public canonical in the XML sitemap', () => {
  const urls = sitemap;
  if (host === customHost) assert.equal(read('CNAME').trim(), 'beilingagency.com');
  assert.ok(urls.length>=14);
  assert.equal(new Set(urls).size,urls.length);
  assert.equal(read("sitemap.txt").replace(/\r\n/g,"\n"),urls.join("\n")+"\n");
  for (const address of urls) {
    assert.ok(address.startsWith(host));
    const name = address.slice(host.length) || "index.html";
    assert.match(name,/^(?:learn\/)?[a-z-]+\.html$/);
    assert.equal(elements(read(name)).find(t => t.tag === 'link' && t.rel === 'canonical')?.href, address);
  }
});
