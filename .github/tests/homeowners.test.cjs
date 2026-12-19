// Run with node --test .github/tests/homeowners.test.cjs. No network or message handlers.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');

const path = file => join(__dirname, '../..', file);
const read = file => readFileSync(path(file), 'utf8');
const host = 'https://beiling1985-pixel.github.io/matt-link-in-bio/';
const number = '+14704703871';
const files = ['index.html', 'mortgage-protection.html', 'home-payment-planner.html',
  'family-life-insurance.html', 'policy-review.html', 'matt-beiling.html', 'mortgage-protection-vs-pmi.html'];

const worksheets = ['emergency-binder.html', 'mortgage-payoff.html', 'beneficiary-organizer.html', 'annual-coverage-review.html'];
const family = ['family-protection.html', ...worksheets];

for (const file of [...files, 'free-resources.html', ...family]) {
  const page = read(file);
  test(file + ' has a discoverable primary page and working links', () => {
    const url = host + (file === 'index.html' ? '' : file);
    const graph = JSON.parse(page.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
    assert.equal(graph.find(x => x['@type'] === 'InsuranceAgency').telephone, number);
    assert.equal(graph.find(x => x['@type'] === 'WebPage').url, url);
    assert.ok(page.includes('rel="canonical" href="' + url + '"'));
    assert.ok(page.includes('property="og:url" content="' + url + '"'));
    assert.ok(read('sitemap.xml').includes('<loc>' + url + '</loc>'));
    assert.equal((page.match(/<h1\b/g) || []).length, 1);
    const image = page.match(/property="og:image" content="([^"]+)"/)[1];
    assert.ok(image.startsWith(host) && existsSync(path(image.slice(host.length))));
    const menu = page.match(/<nav\b[\s\S]+?<\/nav>/)[0];
    assert.ok(menu.includes('family-protection.html'));
    assert.ok(menu.includes('home-payment-planner.html') && !menu.includes('careers.html'));
    for (const [, link] of page.matchAll(/(?:href|src)="([^"]*)"/g)) {
      if (/^(?:https:|tel:|sms:)/.test(link)) continue;
      const [to, fragment] = link.split('#');
      const dest = !to ? file : to === './' ? 'index.html' : to;
      assert.ok(existsSync(path(dest)), link);
      if (fragment) assert.ok(read(dest).includes('id="' + fragment + '"'), link);
    }
  });

  test(file + ' protects private entries and sends no data from the page', () => {
    assert.ok(page.includes("connect-src 'none'") && page.includes("form-action 'none'"));
    assert.doesNotMatch(page, /<form\b|<iframe\b|(?:src|action)="(?:https?:)?\/\//i);
    if (file === 'free-resources.html') {
      assert.doesNotMatch(page, /sms:|<textarea|<input(?! type="checkbox")/);
      assert.match(page, /href="tel:\+14704703871"/);
      return;
    }
    assert.match(page, /Reply STOP to stop texts/);
    assert.match(page, /AI assistant/);
    const numbers = [...page.matchAll(/href="(?:tel|sms):([^"?]+)/g)].map(m => m[1]);
    assert.ok(numbers.length >= 3 && numbers.every(n => n === number));
    if (family.includes(file)) {
      const preview = page.match(/class="preview-sms"[^>]*>([^<]+)</)[1];
      const links = [...page.matchAll(/href="sms:[^?]+\?body=([^"]+)"/g)];
      assert.equal(links.length, 1);
      assert.equal(decodeURIComponent(links[0][1]), preview);
      assert.match(preview, /schedule a life insurance review/);
      assert.doesNotMatch(preview, /\d|\$/);
      assert.ok(page.includes('id="request"') && page.includes('id="zone"'));
      return;
    }
    const questions = [...page.matchAll(/data-message="([^"]+)"/g)].map(m => m[1]);
    assert.equal(questions.length, 3);
    assert.ok(questions[1].includes('keep this on text'));
    assert.ok(questions[2].includes('talk by phone'));
    for (const draft of questions) assert.doesNotMatch(draft, /[0-9$]/);
    const fallback = page.split('<section id="contact"')[1].match(/sms:[^?]+\?body=([^"]+)/)[1];
    assert.equal(decodeURIComponent(fallback), questions[0]);
  });
}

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
  require('node:vm').runInNewContext(read('family-kit.js'), {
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
  const pages = [...files, 'free-resources.html', ...family];
  const names = new Set();
  for (const file of pages) {
    const html = read(file);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
    const web = graph.find(n => n['@type'] === 'WebPage');
    const agency = graph.find(n => n['@type'] === 'InsuranceAgency');
    const person = graph.find(n => n['@type'] === 'Person');
    assert.equal(agency.employee['@id'], person['@id']);
    assert.equal(person.url, host + 'matt-beiling.html');
    assert.equal(web.publisher['@id'], agency['@id']);
    assert.ok(!names.has(web.name));
    names.add(web.name);
    assert.match(html, /name="robots" content="index,follow,max-image-preview:large"/);
    assert.ok(html.includes('href="matt-beiling.html"') && html.includes('href="mortgage-protection-vs-pmi.html"'));
    assert.equal(graph.find(n => n['@type'] === 'ImageObject').url,html.match(/property="og:image" content="([^"]+)"/)[1]);
    assert.doesNotMatch(html,/aggregateRating|priceRange|Iowa|guaranteed approval/i);
  }
  assert.match(read('index.html'),/google-site-verification/);
  assert.doesNotMatch(read('find.js'),/sendBeacon|XMLHttpRequest|fetch\(|localStorage|sessionStorage/);
});

test('Google text fallback stays aligned with every public canonical in the XML sitemap', () => {
  const urls = Array.from(read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g), m=>m[1]);
  assert.ok(urls.length>=14);
  assert.equal(new Set(urls).size,urls.length);
  assert.equal(read("sitemap.txt").replace(/\r\n/g,"\n"),urls.join("\n")+"\n");
  for (const address of urls) {
    assert.ok(address.startsWith("https://beiling1985-pixel.github.io/matt-link-in-bio/"));
    const name = address.slice("https://beiling1985-pixel.github.io/matt-link-in-bio/".length) || "index.html";
    assert.match(name,/^[a-z-]+\.html$/);
    assert.ok(read(name).includes('rel="canonical" href="'+address+'"'));
  }
});
