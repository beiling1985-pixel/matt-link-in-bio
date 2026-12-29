// Price ranges for the mortgage price page. No insurer names here on purpose: these blend several of them.
const PRICE = (() => {
'use strict';
// Blended monthly prices per $1,000 of coverage. These are ranges across several insurers,
// not one insurer's rates. Refresh the numbers and both dates together.
const RATES = {
  checked: '2026-12-22', until: '2027-07-01',
  ages: [18,20,25,30,35,40,45,50,52,55,57,60,62,65,67,70,72,75,77,80,82,85],
  // Whole life by sex and tobacco use: [lowest, highest] for someone in good health.
  life: {
    FN: [[1.25,1.30,1.36,1.37,1.39,1.73,2.15,2.30,2.42,2.57,2.67,2.91,3.35,3.74,4.18,4.80,5.37,6.42,7.89,9.67,10.82,14.08],
         [1.67,1.73,1.81,1.83,1.85,2.30,2.86,3.07,3.23,3.42,3.56,3.88,4.46,4.99,5.57,6.40,7.16,8.56,10.52,13.59,16.08,20.93]],
    FT: [[1.42,1.54,1.81,1.99,2.03,2.36,2.73,2.95,3.14,3.43,3.74,4.26,4.65,5.29,5.94,6.99,7.95,9.46,10.96,13.68,15.86,19.79],
         [1.69,1.83,2.15,2.36,2.40,3.05,3.86,4.18,4.44,4.86,5.30,6.04,6.58,7.50,8.42,9.90,11.26,13.40,15.53,19.38,22.46,28.03]],
    MN: [[1.37,1.41,1.62,1.57,1.65,2.08,2.56,2.76,2.96,3.27,3.45,3.75,4.17,4.74,5.35,6.43,7.32,8.85,10.54,12.48,13.71,17.31],
         [1.83,1.88,2.16,2.09,2.20,2.77,3.41,3.68,3.95,4.35,4.60,5.01,5.56,6.32,7.14,8.58,9.77,11.80,14.05,17.54,20.37,25.71]],
    MT: [[1.80,1.94,2.31,2.30,2.60,3.08,3.63,3.96,4.21,4.66,5.17,6.02,6.68,7.78,8.72,10.33,11.56,13.70,15.62,19.04,21.72,26.46],
         [2.14,2.31,2.74,2.73,3.08,3.98,5.14,5.61,5.96,6.61,7.32,8.54,9.46,11.03,12.35,14.63,16.38,19.41,22.14,26.97,30.76,37.48]]
  },
  // Term, no exam, by length and tobacco use. Each list stops at the oldest age this tool prices that length.
  // The tobacco (T) lists are kept for reference only. Tobacco prices are the non-tobacco range times termTobacco.
  termAges: [20,25,30,35,40,45,50,55,60,65], termFee: 8.55,
  term: {
    '15N': [.108,.108,.117,.149,.227,.343,.558,.830,1.133,1.913], '15T': [.204,.204,.232,.303,.482,.725,1.090,1.504,1.975,4.152],
    '20N': [.124,.124,.161,.206,.304,.441,.675,1.038,1.913,2.499], '20T': [.221,.221,.277,.381,.589,.927,1.314,1.912,3.448,4.750],
    '25N': [.171,.171,.217,.266,.384,.564,.905,1.360,2.404,3.218], '25T': [.258,.258,.324,.459,.695,1.019,1.513,2.288,3.758,5.069],
    '30N': [.181,.181,.221,.273,.419,.639,1.029,1.552,2.744],       '30T': [.295,.295,.392,.532,.840,1.283,1.907,2.860,4.921]
  }
};

const at = (xs, ys, x) => {
  if (x <= xs[0]) return ys[0];
  const last = Math.min(xs.length, ys.length) - 1;
  if (x >= xs[last]) return ys[last];
  let i = 1; while (xs[i] < x) i++;
  return ys[i-1] + (ys[i] - ys[i-1]) * (x - xs[i-1]) / (xs[i] - xs[i-1]);
};
// Rough on purpose: whole dollars under $100 a month, steps of $5 above. The exact price comes from a real quote.
const span = (lo, hi) => { const step = hi < 100 ? 1 : 5, low = Math.max(1, Math.floor(lo / step) * step); return [low, Math.max(low + step, Math.ceil(hi / step) * step)]; };
const either = (sex, fn) => {
  const all = (sex ? [sex] : ['F','M']).map(fn);
  return [Math.min(...all.map(x => x[0])), Math.max(...all.map(x => x[1]))];
};

// Whole life sized to a number of house payments.
const lifeLimit = (age, health) => health === 'major' ? 25000 : age <= 75 ? 100000 : 40000;
function lifeRange({ age, sex, tobacco, health }, cover) {
  const k = cover / 1000, major = health === 'major', smoker = tobacco === 'T';
  const large = cover > 50000 ? 1.15 : 1; // Fewer insurers write whole life this large without an exam.
  return span(...either(sex, s => {
    const low = (use, times) => (at(RATES.ages, RATES.life[s + use][0], age) * k * large + 3.2) * times;
    const high = (use, times) => (at(RATES.ages, RATES.life[s + use][1], age) * k + 3.8) * times;
    if (!major) return health === 'some' ? [low(tobacco, 1.15), high(tobacco, 1.35)] : [low(tobacco, 1), high(tobacco, 1)];
    // Guaranteed plans set the top of this range, and they cost the same with or without tobacco.
    const top = high('N', at([63,72], [2.55,2.25], age));
    return smoker ? [low('T', 1.75), Math.max(top, high('T', 1.85))] : [low('N', 1.95), top];
  }));
}

// Level term sized to a share of the loan.
const LONGEST = [[60,30],[65,25]];
function termYears(age, wanted) {
  const cap = LONGEST.find(([oldest]) => age <= oldest)?.[1];
  return cap ? Math.min(cap, wanted) : 0;
}
// How much more tobacco costs for term, as [oldest age, times the low end, times the high end]. From published benchmarks; whole life has its own tobacco rates above.
const termTobacco = [[59,2.5,3.5],[Infinity,3,5]];
function termRange({ age, sex, tobacco, health }, cover, years) {
  // The middle of the market for no-exam term. Some insurers charge women less, and extra benefits cost a little more.
  const middle = at(RATES.termAges, RATES.term[years + 'N'], age) * cover / 1000 + RATES.termFee, large = cover > 450000 ? 1.1 : 1;
  const [low, high] = either(sex, s => [middle * (s === 'F' ? .75 : .93), middle * (health === 'good' ? 1.16 : 1.25) * large]);
  if (tobacco !== 'T') return span(low, high);
  const [, lowTimes, highTimes] = termTobacco.find(([oldest]) => age <= oldest);
  return span(low * lowTimes, high * highTimes);
}

function quote(p) {
  const pay = [1,2,3].map(n => {
    const want = p.payment * 12 * n, cover = Math.min(want, lifeLimit(p.age, p.health));
    const full = cover === want;
    return { id: full ? 'pay' + n : 'paymost', cover, full, months: full ? n * 12 : Math.floor(cover / p.payment), range: lifeRange(p, cover) };
  });
  const years = p.health === 'major' ? 0 : termYears(p.age, p.years);
  const loan = years ? [50,75,100].map(n => {
    const cover = Math.round(p.owed * n / 100000) * 1000;
    return cover < 25000 ? null : { id: 'loan' + n, share: n, cover, range: termRange(p, cover, years) };
  }).filter(Boolean) : [];
  // Not here for the mortgage: a set amount of whole life for final bills, or of term for a family's income.
  const final = [10, 15, 25].map(k => ({ id: 'final' + k, cover: k * 1000, range: lifeRange(p, k * 1000) }));
  const familyYears = p.health === 'major' ? 0 : termYears(p.age, p.term || p.years);
  const family = familyYears ? [100, 250, 500].map(k => ({ id: 'family' + k, cover: k * 1000, range: termRange(p, k * 1000, familyYears) })) : [];
  return { pay, loan, years, final, family, familyYears };
}
return { RATES, quote, lifeLimit, lifeRange, termRange };
})();

