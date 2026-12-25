// Guards the tobacco prices for term cover. Run: node --test .github/tests/tobacco-term.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../price/quote.js'), 'utf8') + ';globalThis.tool=PRICE', context);
const { quote, termRange, lifeRange } = context.tool;
const person = { age: 45, sex: 'M', tobacco: 'N', health: 'good', payment: 1600, owed: 200000, years: 20, term: 20 };
const SEXES = ['', 'F', 'M'], TERMS = [15, 20, 25, 30];
const ages = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => i + from);
const times = age => age < 60 ? [2.5, 3.5] : [3, 5];

// Lows round down and highs round up, to $1 under $100 a month and $5 above, so a shown price can hide up to one step.
const step = range => range[1] < 100 ? 1 : 5;
function matches(plain, smoker, age, label) {
  const [low, high] = times(age), p = step(plain), s = step(smoker), note = `${label}: ${plain} became ${smoker}`;
  assert.ok(smoker[0] > low * plain[0] - s && smoker[0] < low * (plain[0] + p), 'low end, ' + note);
  assert.ok(smoker[1] > high * (plain[1] - p) && smoker[1] < high * plain[1] + s, 'high end, ' + note);
  assert.ok(smoker[0] >= plain[0] && smoker[1] >= plain[1], 'cheaper with tobacco, ' + note);
}

test('tobacco term prices are 2.5 to 3.5 times the non-tobacco range, and 3 to 5 times from age 60', () => {
  let seen = 0;
  for (const age of ages(18, 65)) for (const sex of SEXES) for (const health of ['good', 'some']) for (const years of TERMS) for (const owed of [50000, 200000, 700000]) {
    const me = { ...person, age, sex, health, owed, years, term: years }, plain = quote(me), smoker = quote({ ...me, tobacco: 'T' });
    assert.equal(smoker.years, plain.years); assert.equal(smoker.familyYears, plain.familyYears);
    for (const kind of ['loan', 'family']) {
      assert.ok(plain[kind].length > 0); assert.equal(smoker[kind].length, plain[kind].length);
      plain[kind].forEach((x, i) => {
        assert.equal(smoker[kind][i].cover, x.cover);
        matches(x.range, smoker[kind][i].range, age, `${kind} ${age} ${sex || 'either'} ${health} ${years}y ${x.cover}`); seen++;
      });
    }
  }
  assert.ok(seen > 10000);
});

test('the ratio is close to exact when rounding is small', () => {
  for (const age of [40, 59, 60, 65]) for (const sex of SEXES) for (const health of ['good', 'some']) for (const cover of [450000, 451000, 1000000]) {
    const me = { ...person, age, sex, health }, plain = termRange(me, cover, 20), smoker = termRange({ ...me, tobacco: 'T' }, cover, 20);
    times(age).forEach((want, i) => assert.ok(Math.abs(smoker[i] / plain[i] / want - 1) < .05, `${age} ${sex} ${cover}: ${plain} became ${smoker}`));
  }
});

test('the higher tobacco factors start at 60, not before', () => {
  const ratio = age => { const at = tobacco => termRange({ ...person, age, tobacco }, 1000000, 20), n = at('N'), t = at('T'); return [t[0] / n[0], t[1] / n[1]]; };
  for (const [age, low, high] of [[18, 2.5, 3.5], [59, 2.5, 3.5], [60, 3, 5]]) {
    const [a, b] = ratio(age); assert.ok(Math.abs(a - low) < .15 && Math.abs(b - high) < .15, `${age}: ${a}, ${b}`);
  }
});

test('tobacco does not change which terms are offered', () => {
  for (const [age, years] of [[60, 30], [61, 25], [65, 25], [66, 0], [70, 0], [85, 0]]) for (const tobacco of ['N', 'T']) {
    const q = quote({ ...person, age, tobacco, years: 30, term: 30 });
    assert.equal(q.years, years); assert.equal(q.familyYears, years);
    assert.equal(q.loan.length, years ? 3 : 0); assert.equal(q.family.length, years ? 3 : 0);
  }
  const major = quote({ ...person, tobacco: 'T', health: 'major' }); assert.equal(major.loan.length + major.family.length, 0);
});

// Copied from the tool before the tobacco change. Update these only when the rates themselves are refreshed.
test('non-tobacco term prices did not move', () => {
  for (const [age, sex, health, cover, years, range] of [
    [18, '', 'good', 100000, 20, [15, 25]], [30, 'F', 'good', 250000, 20, [36, 57]], [45, '', 'good', 100000, 20, [39, 62]],
    [45, 'M', 'some', 200000, 15, [71, 97]], [59, 'M', 'good', 500000, 30, [1170, 1610]], [60, '', 'good', 100000, 30, [210, 330]],
    [65, 'F', 'some', 250000, 25, [605, 1020]], [65, 'M', 'good', 100000, 20, [240, 300]]
  ]) assert.deepEqual([...termRange({ age, sex, health, tobacco: 'N' }, cover, years)], range, `${age} ${sex} ${health} ${cover} ${years}y`);
});

test('whole life tobacco prices did not move', () => {
  for (const [age, sex, health, cover, range] of [
    [45, '', 'good', 10000, [30, 56]], [60, 'F', 'some', 25000, [125, 210]], [70, 'M', 'major', 15000, [275, 415]], [45, 'M', 'good', 57600, [240, 300]]
  ]) assert.deepEqual([...lifeRange({ age, sex, health, tobacco: 'T' }, cover)], range, `${age} ${sex} ${health} ${cover}`);
});
