// Compute only in this page. The SMS link never reads any of these values.
(() => {
  const byId = id => document.getElementById(id);
  const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
  const controls = ['years','bal','inc','kid'].map(key => byId('p-'+key));
  function update() {
    const [years,balance,income,age] = controls.map(el => el.valueAsNumber);
    const remaining = Math.max(0,18-age);
    const incomeYears = Math.max(5,remaining);
    const values = [years + ' yrs', money.format(balance), money.format(income), age >= 18 ? '18+' : String(age)];
    controls.forEach((input,index) => {
      byId('o-'+input.id.slice(2)).textContent = values[index];
      input.setAttribute('aria-valuetext',values[index]);
    });
    for (const [bar,n] of [['m',years],['k',remaining],['i',incomeYears]]) {
      byId('b-'+bar).style.transform = 'scaleX(' + n/30 + ')';
      byId('t-'+bar).textContent = n + (n===1?' yr':' yrs');
    }
    const duration = Math.max(years,remaining);
    byId('r-len').textContent = duration + (duration===1?' year':' years');
    byId('r-amt').textContent = money.format(balance + income*incomeYears);
  }
  controls.forEach(input => input.addEventListener('input', update));
  window.addEventListener('pageshow',update);
  update();
})();
