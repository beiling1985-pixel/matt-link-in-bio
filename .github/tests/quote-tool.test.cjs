// Guards the price page. Run: node --test .github/tests/quote-tool.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const context = vm.createContext({});
vm.runInContext(read('price/quote.js') + ';globalThis.tool=PRICE', context);
const { quote, termRange, RATES } = context.tool;
const page = read('price/index.html'), ui = read('price/page.js');
const person = { age: 45, sex: 'M', tobacco: 'N', health: 'good', payment: 1600, owed: 200000, years: 20 };
const ages = Array.from({ length: 68 }, (_, i) => i + 18);

test('a typical no-exam term price sits inside the range, and the range stays useful', () => {
  // [age, coverage, 20-year price a month], from a published no-exam rate guide, for someone healthy who does not use tobacco.
  for (const [age, cover, price] of [[30,250000,48.69],[35,250000,60.09],[40,250000,84.55],[45,100000,52.63],[50,100000,76.1],[55,100000,112.39],[60,100000,199.88]]) for (const sex of ['', 'F', 'M']) {
    const [low, high] = termRange({ ...person, age, sex }, cover, 20);
    assert.ok(low < price && price < high, `${age} ${sex}, ${cover}: ${price} is outside ${low} to ${high}`);
    assert.ok(high / low < 1.75, `${age} ${sex}, ${cover}: ${low} to ${high} is too wide to help anyone`);
  }
});

test('every answer gives a real range that never falls as age or tobacco use goes up', () => {
  for (const sex of ['', 'F', 'M']) for (const health of ['good', 'some', 'major']) {
    let before = 0;
    for (const age of ages) {
      const plain = quote({ ...person, sex, health, age }), smoker = quote({ ...person, sex, health, age, tobacco: 'T' });
      for (const { range } of [...plain.pay, ...plain.loan, ...smoker.pay, ...smoker.loan])
        assert.ok(range[0] > 0 && range[1] > range[0] && range[1] < 5000, `${age} ${sex} ${health}: ${range}`);
      const year = plain.pay[0].range;
      assert.ok(year[1] >= before - 5,  // prices move in steps of $5
         `${age} ${sex} ${health} drops from ${before} to ${year[1]}`);
      assert.ok(smoker.pay[0].range[1] >= year[1] * .95, `${age} ${sex} ${health} costs less with tobacco`);
      before = year[1];
    }
  }
});

test('coverage follows the house: one to three years of payments, and half to all of the loan', () => {
  const q = quote(person);
  assert.deepEqual([...q.pay].map(x => x.cover), [19200, 38400, 57600]);
  assert.deepEqual([...q.loan].map(x => x.cover), [100000, 150000, 200000]);
  assert.equal(quote({ ...person, age: 58, years: 30 }).years, 30);
  assert.equal(quote({ ...person, age: 63, years: 30 }).years, 25);
  assert.equal(quote({ ...person, age: 66 }).loan.length, 0);
  assert.equal(quote({ ...person, health: 'major' }).loan.length, 0);
});

test('the picture is the quote: 36 panes, twelve to a window, four rows to a loan', () => {
  const panes = JSON.parse(read('price/house.js').match(/\/\*PANES\*\/(.*?)\/\*END\*\//s)[1]);
  assert.equal(panes.length, 36);
  for (const win of [0, 1, 2]) assert.equal(panes.filter(p => p[0] === win).length, 12);
  for (const row of [0, 1, 2, 3]) assert.equal(panes.filter(p => p[1] === row).length, 9);
});

test('every question can be answered, in the right order for each goal', () => {
  const ask = vm.runInNewContext('(' + ui.match(/const ASK = (\{[\s\S]*?\n  \});/)[1] + ')');
  const paths = vm.runInNewContext('(' + ui.match(/const PATH = (\{[\s\S]*?\n  \});/)[1] + ')');
  for (const [goal, path] of Object.entries(paths)) {
    assert.equal(path[0], 'goal'); assert.equal(path.at(-1), 'health');
    for (const id of path) assert.ok(ask[id].q && (ask[id].pick?.length || ask[id].amount || ask[id].number), `${goal}: ${id}`);
  }
  assert.ok(!paths.pay.includes('owed') && !paths.loan.includes('payment') && !paths.final.includes('payment'), 'Only ask what the price needs.');
  const goals = [...[...ask.goal.pick].map(x => x[0]), ...[...ask.other.pick].map(x => x[0])].filter(x => !['other', 'review'].includes(x));
  assert.deepEqual(goals.sort(), Object.keys(paths).sort());
  // The first question is already written into the price page, so both copies must match. The home page links straight to each answer.
  for (const words of [ask.goal.q, ...[...ask.goal.pick].flatMap(x => [...x].slice(1))]) assert.ok(page.includes('>' + words + '<'), words);
  for (const goal of ['pay', 'loan', 'other']) assert.match(read('index.html'), new RegExp('href="price/#' + goal + '"'), goal);
});

test('final expense and family income have their own prices', () => {
  const q = quote(person);
  assert.deepEqual([...q.final].map(x => x.cover), [10000, 15000, 25000]); assert.deepEqual([...q.family].map(x => x.cover), [100000, 250000, 500000]);
  assert.equal(quote({ ...person, health: 'major' }).family.length, 0); assert.equal(quote({ ...person, age: 80 }).final.length, 3);
});

test('call, text and book sit right under the price, with what happens next below them', () => {
  const result = page.slice(page.indexOf('class="result"'), page.indexOf('class="below"')), order = ['id="pays"', 'data-ba="call"', 'data-ba="text"', 'data-ba="book"', 'What happens next', 'Change an answer'].map(x => result.indexOf(x));
  assert.ok(order.every((x, i) => x > (order[i - 1] ?? -1)), String(order));
  // A computer never gets a text link as its only button.
  assert.match(read('site.css'), /@media not all and \(pointer:coarse\)\{[^@]*\.ba-next \[data-ba=text\][^{]*\{display:none\}/);
});

test('the question count starts at the length of the mortgage path', () => {
  const paths = vm.runInNewContext('(' + ui.match(/const PATH = (\{[\s\S]*?\n  \});/)[1] + ')');
  assert.equal(paths.loan.length, 7); assert.match(ui, /let path = PATH\.loan, at = 0/);
  assert.ok(page.includes('Question 1 of 7') && page.includes('A few quick taps')); assert.equal(page.match(/id="steps"[^>]*>(.*?)<\/div>/)[1].match(/<i/g).length, 7);
});

test('the same two names are used from the first question to the table', () => {
  for (const name of ['House payments', 'The mortgage']) assert.ok(page.split('>' + name + '<').length - 1 >= 3, name);
});

test('every id the script reaches for is on the page', () => {
  const made = ['num', 'slide'];   // drawn by the script itself
  for (const [, id] of ui.matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(made.includes(id) || page.includes(`id="${id}"`), id);
});

test('entries stay on the page', () => {
  const policy = page.match(/Content-Security-Policy" content="([^"]*)"/)[1];
  assert.match(policy, /script-src 'self';/);
  const api = 'https://icl-agent-api.onrender.com/v1/public/';
  assert.equal(policy.match(/connect-src ([^;]+);/)[1], api+'price-check '+api+'web-quote-intake '+api+'site-count');
  assert.match(page, /<body[^>]*data-recording="off"/);
  assert.doesNotMatch(ui, /fetch\(|sendBeacon|XMLHttpRequest|localStorage|sessionStorage|location\.(href|search)\s*=/);
  assert.match(read('agency-privacy.js'), /dataset\.recording === 'off'/);
});

test('messages to Matt carry plain words, never an age, amount or health answer', () => {
  const want = ui.match(/const WANT = (\{[\s\S]*?\});/)[1];
  assert.doesNotMatch(want.replace(/\b(pay|loan)\d+/g, ''), /\d|\$|tobacco|health|condition/i);
});

test('the review date is still ahead', () => {
  assert.ok(new Date().toISOString().slice(0, 10) < RATES.until, 'Refresh the rates in price/quote.js, then move both dates.');
});

test('the price is called an estimate right beside the number, and in the footer', () => {
  assert.match(page, /<span class="est">Your estimated price:<\/span> <span class="price" id="price" aria-hidden="true"><\/span><span class="per">a month<\/span>/);
  assert.ok(page.slice(page.indexOf('<footer>')).includes('Estimates only, not a quote or an offer of insurance.'));
});
