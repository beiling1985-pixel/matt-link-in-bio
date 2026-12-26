const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, statSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '../..');
const read = path => readFileSync(join(root, path), 'utf8');
const graph = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const hub = read('articles/index.html'), learn = read('learn/index.html');
const list = graph(hub).find(n => n['@id'].endsWith('/articles/#coverage')).itemListElement;
const xml = read('sitemap.xml'), txt = read('sitemap.txt').trim().split('\n');

test('life guides have distinct titles and URLs in the article index', () => {
  assert.equal(new Set(list.map(i => i.url)).size, 10);
  assert.equal(new Set(list.map(i => i.name)).size, 10);
  assert.deepEqual(list.map(i => i.position), [1,2,3,4,5,6,7,8,9,10]);
});

for (const { url, name } of list) {
  const path = new URL(url).pathname;
  const html = read(path + 'index.html');
  const main = html.match(/<main .*?>(.*?)<\/main>/s)[1];
  const nodes = graph(html), article = nodes.find(n => n['@type'] === 'Article');
  test(name + ' has complete article and FAQ data', () => {
    assert.ok(html.includes('<title>' + name + '</title>'));
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.equal(article['@id'], url + '#article');
    assert.equal(article.headline, plain(main.match(/<h1>(.*?)<\/h1>/)[1]));
    assert.equal(article.description, plain(html.match(/name="description" content="(.*?)"/)[1]));
    assert.equal(article.mainEntityOfPage['@id'], url + '#page');
    assert.equal(article.datePublished, '2026-12-26');
    assert.ok(plain(main).split(/\s+/).length > 1700);
    assert.match(main, /<table aria-label="[^"]+" class="guide-table"/);
    assert.doesNotMatch(main, /NEEDS CHECK|\*\*|\]\(|Schema:|December 28|guaranteed (approval|rates)/i);
    assert.doesNotMatch(JSON.stringify(nodes), /aggregateRating|reviewRating/i);
    const shown = [...main.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/gs)]
      .map(([,q,a]) => [plain(q), plain(a)]);
    assert.ok(shown.length >= 5);
    assert.deepEqual(nodes.find(n => n['@type'] === 'FAQPage').mainEntity.map(q => [q.name, q.acceptedAnswer.text]), shown);
  });

  test(name + ' is discoverable and links to working tools and guides', () => {
    assert.ok(hub.includes('href="' + path.slice('/articles/'.length) + '"'));
    assert.ok(learn.includes('href="..' + path + '"'));
    assert.equal(txt.filter(u => u === url).length, 1);
    assert.equal(xml.split('<loc>' + url + '</loc>').length, 2);
    for (const dest of ['price/', 'estimator/', 'mortgage-quote/', 'final-expense-quote/', 'text-us/', 'states/ohio/'])
      assert.ok(main.includes('href="../../' + dest + '"'), dest);
    for (const [,ref] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const target = new URL(ref, url);
      if (target.origin !== 'https://beilingagency.com') continue;
      const file = target.pathname + (target.pathname.endsWith('/') ? 'index.html' : '');
      assert.ok(statSync(join(root, file)).isFile(), file);
      if (target.hash) assert.ok(read(file).includes('id="' + target.hash.slice(1) + '"'), ref);
    }
  });
}
