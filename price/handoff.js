// What happens after the price: three optional taps, a text the homeowner can edit and send, and a link for a spouse.
// Nothing here is sent or saved. Age, health, tobacco, sex, the loan balance and the house payment never reach this file.
const HANDOFF = (() => {
  'use strict';
  // The product rule: payments are whole life, paying off the loan is term life.
  const KIND = { pay: 'whole life', loan: 'term life', final: 'whole life', family: 'term life' };
  const COVERS = { pay: [1, 2, 3], loan: [50, 75, 100], final: [10000, 15000, 25000], family: [100000, 250000, 500000] };   // in the order the tool shows them
  const STATES = ['OH', 'GA', 'NC', 'SC', 'TN', 'KY', 'IN', 'MI', 'WI', 'TX'];
  const SAYS = {
    fit: { yes: 'That range fits my monthly budget.', lower: 'I need it to be lower.', checking: 'I’m just checking prices.' },
    gap: { none: 'I don’t have life insurance yet.', work: 'I only have life insurance through work.', review: 'I have a policy to review.' },
    when: { week: 'I’m ready this week.', month: 'I’d like it in place within 30 days.', research: 'I’m just researching for now.' }
  };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const money = n => '$' + n.toLocaleString('en-US'), span = r => money(r[0]) + '–' + money(r[1]);

  // v is the choice on screen: { mode, pick, months, range }. months is only for payments.
  function purpose({ mode, pick, months }, whose = 'the') {
    if (mode === 'pay') { const m = months || (pick + 1) * 12, n = m / 12; return 'for ' + (m % 12 ? m + ' months' : n === 1 ? '1 year' : n + ' years') + ' of mortgage payments'; }
    if (mode === 'loan') return 'to pay off ' + ['half of ' + whose + ' mortgage', '75% of ' + whose + ' mortgage', whose + ' full mortgage'][pick];
    return mode === 'final' ? 'for final expenses' : 'for ' + whose + ' family';
  }
  const label = (v, whose) => KIND[v.mode] + ' ' + purpose(v, whose);

  function message(v, taps = {}, ref = '') {
    const said = Object.keys(SAYS).map(q => has(SAYS[q], taps[q]) && SAYS[q][taps[q]]).filter(Boolean);
    return ['Hi Beiling Agency, I used your price tool. I’m looking at ' + label(v, 'my') + ', about ' + span(v.range) + ' a month (estimate).',
      ...said, 'Can you get me an exact price?', ref && '(Ref: ' + ref + ')'].filter(Boolean).join(' ').replaceAll('’', '\'');
  }
  const smsHref = (body, apple) => 'sms:+14704703871' + (apple ? '&' : '?') + 'body=' + encodeURIComponent(body);

  // The choices ride after the #, which browsers never send to a server.
  function link(base, v, { state = '', ref = '' } = {}) {
    const p = new URLSearchParams({ cover: COVERS[v.mode][v.pick] });
    if (v.mode === 'pay' && v.months && v.months !== (v.pick + 1) * 12) p.set('months', v.months);
    p.set('range', v.range.join('-'));
    if (STATES.includes(state)) p.set('state', state);
    return base + (ref ? '?ref=' + encodeURIComponent(ref) : '') + '#' + v.mode + '&' + p;
  }
  // Reads a shared link. Anything unexpected is ignored, so a broken link still opens the tool.
  function open(hash) {
    const [mode, ...rest] = String(hash).replace(/^#/, '').split('&'), p = new URLSearchParams(rest.join('&'));
    if (!has(COVERS, mode)) return null;
    const pick = COVERS[mode].findIndex(c => String(c) === p.get('cover')); if (pick < 0) return null;
    const out = { mode, pick }, months = p.get('months'), range = /^([1-9]\d{0,3})-([1-9]\d{0,3})$/.exec(p.get('range') || '');
    if (mode === 'pay' && /^[1-9]\d?$/.test(months) && Number(months) < 36) out.months = Number(months);
    if (range && Number(range[1]) < Number(range[2])) out.range = [Number(range[1]), Number(range[2])];
    if (STATES.includes(p.get('state'))) out.state = p.get('state');
    return out;
  }

  function hint(v, { fit, gap, when } = {}) {
    const soon = when === 'week' || when === 'month';
    const next = fit === 'lower' ? (v.pick ? 'Pick ' + (v.mode === 'pay' ? 'fewer years' : 'a smaller amount') + ' above to see a lower range.' : 'This is the smallest choice here. Text us a number that works and we’ll see what’s available.')
      : when === 'research' || fit === 'checking' ? 'No pressure. Share the link below and look at it together whenever you like.'
      : fit === 'yes' && soon ? 'A text or call is the next step. Send the summary below, or call 470-470-3871.'
      : fit === 'yes' ? 'Good to know. Text us when you want an exact price.'
      : soon ? 'We can get you an exact price. Send the summary below when you’re ready.' : '';
    const have = { none: 'We’ll start from scratch and keep it simple.', work: 'Coverage from work often ends when the job does, so check yours.', review: 'We can review the policy you have for free.' }[gap];
    return [next, have].filter(Boolean).join(' ') || 'Skip any you like. Your answers go in the text below, and you decide whether to send it.';
  }

  // Connects the panel on the price page. Returns the function that hears about each new price.
  function mount({ ref = '' } = {}) {
    const $ = id => document.getElementById(id), box = $('smsDraft'), send = $('smsSend'), taps = {};
    const keys = [...document.querySelectorAll('#handoff [data-tap]')], n = navigator;
    const apple = /iPhone|iPad|iPod/.test(n.userAgent) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
    const sourced = window.beilingDraftWithSource || (s => s);   // find.js names the channel, such as Facebook
    let now = null, draft = '', edited = false, basis = '';
    function refresh() {
      if (!now) return;
      draft = sourced(message(now, taps, ref)); if (!edited) box.value = draft;
      send.setAttribute('href', smsHref(box.value, apple));
      $('smsReset').hidden = !edited; $('smsStale').hidden = !edited || basis === draft;
      const words = hint(now, taps); if ($('tapHint').textContent !== words) $('tapHint').textContent = words;
      for (const k of keys) k.setAttribute('aria-pressed', String(taps[k.dataset.tap] === k.dataset.v));
    }
    for (const k of keys) k.addEventListener('click', () => {
      const { tap, v } = k.dataset; if (taps[tap] === v) delete taps[tap]; else taps[tap] = v;   // a second tap takes it back
      refresh();
    });
    box.addEventListener('input', () => { edited = box.value !== draft; basis = draft; refresh(); });
    $('smsReset').addEventListener('click', () => { edited = false; refresh(); box.focus(); });
    send.addEventListener('click', e => e.stopPropagation());   // the contact chooser would replace the message
    async function copy(text, status, done, otherwise) {
      try { await n.clipboard.writeText(text); status.textContent = done; } catch { status.textContent = otherwise; }
    }
    $('smsCopy').addEventListener('click', () => copy(box.value, $('smsStatus'), 'Message copied', 'Couldn’t copy. Select the message above instead.'));
    $('spouse').addEventListener('click', async () => {
      const url = link(location.origin + location.pathname, now, { state: $('qrState')?.value, ref }), status = $('shareStatus');
      status.textContent = '';
      if (n.share && matchMedia('(pointer:coarse)').matches) {
        try { await n.share({ title: 'What it costs to keep our family in the house', text: 'I looked at ' + label(now, 'our') + '. See what you think.', url }); return; }
        catch (e) { if (e?.name === 'AbortError') return; }   // closed the share sheet on purpose
      }
      await copy(url, status, 'Link copied', 'Copy this link: ' + url);
    });
    return v => {
      if (now && String(now.range) !== String(v.range)) delete taps.fit;   // they answered about a different price
      now = v; const kind = KIND[v.mode];
      $('typeName').textContent = kind[0].toUpperCase() + kind.slice(1) + ' insurance'; $('typeFor').textContent = purpose(v);
      refresh();
    };
  }
  return { KIND, COVERS, STATES, purpose, label, message, smsHref, link, open, hint, mount };
})();
