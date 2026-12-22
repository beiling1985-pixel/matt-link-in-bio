// Adds the mortgage to the income a family would need. Computed on this page only, never sent.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), money = n => '$' + n.toLocaleString('en-US');
  const controls = ['years', 'bal', 'inc', 'kid'].map(k => $('p-' + k));
  function update() {
    const [years, owed, income, age] = controls.map(el => el.valueAsNumber), left = Math.max(0, 18 - age), long = Math.max(years, left);
    const say = [years + (years === 1 ? ' yr' : ' yrs'), money(owed), money(income), age >= 18 ? '18+' : String(age)];
    controls.forEach((el, i) => { $('o-' + el.id.slice(2)).textContent = say[i]; el.setAttribute('aria-valuetext', say[i]); });
    $('r-len').textContent = long + (long === 1 ? ' year' : ' years');
    $('r-amt').textContent = money(owed + income * Math.max(5, left));
  }
  controls.forEach(el => el.addEventListener('input', update)); addEventListener('pageshow', update); update();
})();
