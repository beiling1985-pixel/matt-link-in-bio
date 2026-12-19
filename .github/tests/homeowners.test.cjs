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
  'family-life-insurance.html', 'policy-review.html'];

for (const file of files) {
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
    assert.match(page, /Reply STOP to stop texts/);
    assert.match(page, /AI assistant/);
    const numbers = [...page.matchAll(/href="(?:tel|sms):([^"?]+)/g)].map(m => m[1]);
    assert.ok(numbers.length >= 3 && numbers.every(n => n === number));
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

