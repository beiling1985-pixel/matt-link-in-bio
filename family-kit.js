(() => {
  'use strict';
  const byId = id => document.getElementById(id);

  // The appointment preview reads only these public options. Never use worksheet input.
  const box = document.querySelector('.connect');
  if (box) {
    const day = byId('day'), part = byId('part'), zone = byId('zone');
    const preview = box.querySelector('.preview-sms');
    const link = box.querySelector('.open-text');
    const copy = box.querySelector('.copy-sms');
    const status = box.querySelector('.copy-note');
    const render = () => {
      const fromHub = box.dataset.topic === 'family protection kit';
      const topic = fromHub && location.hash === '#from-planner' ? 'house payment planner' :
        fromHub && location.hash === '#from-will' ? 'family planning guide' : box.dataset.topic;
      const needsZone = Boolean(part.value && !zone.value);
      const windowLabel = day.value ? part.value.toLowerCase() : (part.value ? part.value.toLowerCase() + 's' : '');
      const when = [day.value, windowLabel, zone.value && '(' + zone.value + ')'].filter(Boolean).join(' ');
      const pref = day.value || (part.value && zone.value);
      const channel = document.body.dataset.channel;
      const draft = 'Hi Beiling Agency, I found the ' + topic + (channel ? ' via ' + channel : '') + '. Could we schedule a life insurance review? ' +
        (pref ? 'I prefer ' + when + '. What times are open?' : 'What times do you have open?');
      const message = window.beilingDraftWithSource?.(draft) ?? draft;
      preview.textContent = needsZone ? 'Select your time zone above, or choose Flexible for any time.' : message;
      link.href = 'sms:+14704703871?body=' + encodeURIComponent(message);
      box.querySelector('.zone-note').hidden = !needsZone;
      box.querySelector('.draft-label').hidden = needsZone;
      box.querySelector('.actions').hidden = needsZone;
      zone.setAttribute('aria-invalid', String(needsZone));
      status.textContent = '';
    };
    box.querySelector('.preference').hidden = false;
    box.addEventListener('change', render);
    window.addEventListener('hashchange', render);
    window.addEventListener('pageshow', render);
    render();
    if (navigator.clipboard?.writeText) {
      copy.hidden = false;
      copy.addEventListener('click', async () => {
        const message = preview.textContent;
        try {
          await navigator.clipboard.writeText(message);
          if (message === preview.textContent) status.textContent = 'Copied. Send it to 470-470-3871 when ready.';
        } catch {
          status.textContent = 'Select and copy the preview above. Nothing has been sent.';
        }
      });
    }
  }

  const sheet = byId('worksheet');
  if (!sheet) return;
  const fields = [...sheet.querySelectorAll('input')];
  const amounts = [...sheet.querySelectorAll('[data-money]')];
  const usd = new Intl.NumberFormat('en-US', { style:'currency', currency:'USD' });
  const cents = (raw, i) => {
    if (!raw.trim() && i) return 0;
    const parts = raw.trim().match(/^\$?\s*(\d{1,9}|\d{1,3}(?:,\d{3}){1,2})(?:\.(\d{1,2}))?$/);
    if (!parts) return null;
    const value = Number(parts[1].replace(/,/g,'')) * 100 + Number((parts[2] || '').padEnd(2, '0'));
    return (i > 0 || value > 0) ? value : null;
  };
  function calculate() {
    if (!amounts.length) return;
    const values = amounts.map((el, i) => cents(el.value, i));
    const missing = !amounts[0].value.trim();
    const invalid = values.findIndex((value,i) => value === null && (i || !missing));
    amounts.forEach((el, i) => el.setAttribute('aria-invalid', String(values[i] === null && (i > 0 || !missing))));
    const sum = byId('item-20'), gap = byId('item-21');
    const info = sheet.querySelector('.math-note');
    if (missing || invalid >= 0) {
      sum.textContent = gap.textContent = '—';
      info.textContent = invalid >= 0 ? 'Check “' + amounts[invalid].labels[0].textContent + '”. Use up to nine digits and two decimals. Payoff must be positive.' : 'Enter a payoff amount above to compare funds.';
      return;
    }
    const funds = values[1] + values[2] + values[3];
    const remainder = values[0] - funds;
    sum.textContent = usd.format(funds / 100);
    gap.textContent = usd.format(Math.max(0, remainder) / 100);
    info.textContent = remainder < 0 ? 'The amounts entered exceed the payoff by ' + usd.format(-remainder / 100) + '. Check for duplicated funds.' :
      remainder === 0 ? 'The amounts entered match the payoff.' : 'Amount remaining equals the payoff minus the funds you counted.';
  }
  sheet.addEventListener('input', calculate);
  window.addEventListener('pageshow', calculate);
  calculate();
  sheet.querySelector('.pad-actions').hidden = false;
  const erase = sheet.querySelector('.erase-sheet');
  const confirm = sheet.querySelector('.confirm-clear');
  erase.addEventListener('click', () => {
    confirm.hidden = false;
    byId('keep').focus();
  });
  byId('keep').addEventListener('click', () => {
    confirm.hidden = true;
    erase.focus();
  });
  byId('erase').addEventListener('click', () => {
    for (const input of fields) input.value = '';
    calculate();
    confirm.hidden = true;
    fields[0].focus();
  });
  // Printed values can wrap, even when the screen input is narrower than the answer.
  window.addEventListener('beforeprint', () => {
    sheet.querySelectorAll('.print-value').forEach(line => line.remove());
    for (const input of fields) {
      const line = document.createElement('span');
      line.className = 'print-value';
      line.textContent = input.value;
      input.after(line);
    }
  });
  window.addEventListener('afterprint', () => sheet.querySelectorAll('.print-value').forEach(line => line.remove()));
  sheet.querySelector('.print-sheet').addEventListener('click', () => window.print());
})();
