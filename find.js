// First-touch attribution for a form the visitor chooses to send. Stays in this tab; nothing is sent from here.
(() => {
  try {
    if (sessionStorage.getItem('ba:attr:v1')) return;
    const p = new URLSearchParams(location.search);
    const clean = v => { v = (v || '').trim().toLowerCase().slice(0, 100); return /^[a-z0-9._~ -]+$/.test(v) ? v : null; };
    let ref = null;
    try { const r = new URL(document.referrer); if (r.origin !== location.origin) ref = r.origin + r.pathname; } catch { /* no referrer */ }
    sessionStorage.setItem('ba:attr:v1', JSON.stringify({
      utm_source: clean(p.get('utm_source')), utm_medium: clean(p.get('utm_medium')), utm_campaign: clean(p.get('utm_campaign')),
      utm_content: clean(p.get('utm_content')), utm_term: clean(p.get('utm_term')),
      landing_path: location.pathname.slice(0, 200), referrer: ref ? ref.slice(0, 200) : null,
      first_seen_at: new Date().toISOString()
    }));
  } catch { /* private mode: the form still works without it */ }
})();

(() => {
  'use strict';
  // A shared link can identify its distribution channel, never a visitor.
  const labels = new Map([
    ['text','a text'], ['email','an email'], ['facebook-reel','Facebook Reels'], ['instagram-reel','Instagram Reels'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'],
    ['tiktok','TikTok'], ['tiktok-bio','TikTok'], ['youtube', 'YouTube'], ['partner', 'a referral'], ['newsletter', 'a newsletter'],
    ['chatgpt.com', 'ChatGPT'], ['bing', 'Bing'], ['google', 'Google']
  ]);
  const source = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
  if (labels.has(source)) {
    const label = labels.get(source);
    document.body.dataset.channel = label;
    const params = new URLSearchParams(location.search);
    const prefixes = {facebook:'fp',instagram:'ip','facebook-reel':'fr','instagram-reel':'ir',text:'tx',
      email:'em',linkedin:'li',youtube:'yt',newsletter:'nl',partner:'pt'};
    const raw = params.get('utm_content')?.toLowerCase() ?? '';
    const code = params.getAll('utm_content').length===1 && params.getAll('utm_source').length===1 &&
      /^[a-z]{2}[a-f0-9]{10}$/.test(raw) && prefixes[source]===raw.slice(0,2) ? raw : '';
    if (code) document.body.dataset.creative = code;
    const extra = code ? '&utm_content='+code : '';
    const mark = value => code && !value.endsWith(' (Ref '+code.toUpperCase()+')')
      ? value+' (Ref '+code.toUpperCase()+')' : value;
    for (const a of document.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href');
      if (!/^(?:\.\.\/)?(?:learn\/)?(?:[a-z-]+\.html|\.\/|price\/)?(?:#.*)?$/.test(href) || /^(?:#|$)|(?:careers|privacy|terms)\.html/.test(href)) continue;
      const [path,hash] = href.split('#');
      a.setAttribute('href', path + '?utm_source=' + source + extra + (hash ? '#' + hash : ''));
    }
    // Only carry a known channel into the editable draft shown to the visitor.
    // Shared creative reference only. A visitor can edit or remove it.
    const withChannel = value => mark(value.replace(/^Hi Beiling Agency, (?!I found )/, 'Hi Beiling Agency, I found your site via ' + label + '. '));
    // The policy review and family kit rebuild their drafts after the page loads.
    window.beilingDraftWithSource = withChannel;
    const agencyTexts = document.querySelectorAll('a[href^="sms:+14704703871?body="]');
    if (agencyTexts.length) {
      for (const option of document.querySelectorAll('#contact [data-message]')) {
        option.dataset.message = withChannel(option.dataset.message);
      }
      const draft = document.querySelector('#contact .draft');
      if (draft) draft.textContent = withChannel(draft.textContent);
      for (const link of agencyTexts) {
        const [line,body] = link.getAttribute('href').split('?body=');
        if (body && line === 'sms:+14704703871') link.setAttribute('href', line + '?body=' + encodeURIComponent(withChannel(decodeURIComponent(body))));
      }
    } else if (document.querySelector('#contact [data-message]') && !document.body.classList.contains('fx')) {
      const panel = document.querySelector('#contact');
      for (const option of panel.querySelectorAll('[data-message]')) {
        option.dataset.message = withChannel(option.dataset.message);
      }
      const draft = panel.querySelector('.draft');
      draft.textContent = panel.querySelector('[data-message][aria-pressed="true"]').dataset.message;
      const sms = panel.querySelector('.pill');
      sms.href = sms.href.split('?')[0] + '?body=' + encodeURIComponent(draft.textContent);
    }
  }

  const copy = document.querySelector('.copy-page');
  if (copy && navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const url = document.querySelector('link[rel=canonical]').href;
      const status = document.querySelector('.copy-state');
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Page link copied. Your entries stay private.';
      } catch {
        status.textContent = 'Page link — ' + url;
      }
    });
  }

  const tool = document.querySelector('.gap-tool');
  if (!tool) return;
  const payment = tool.querySelector('#house-cost');
  const available = tool.querySelector('#still-covered');
  const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', minimumFractionDigits:0, maximumFractionDigits:2});
  function parse(field, zeroAllowed) {
    const parts = field.value.trim().match(/^\$?\s*(\d{1,7}|\d{1,3}(?:,\d{3})|\d,\d{3},\d{3})(?:\.(\d{1,2}))?$/);
    const cents = parts ? Number(parts[1].replaceAll(',','')) * 100 + Number((parts[2] || '').padEnd(2,'0')) : null;
    const ok = cents !== null && (zeroAllowed || cents > 0);
    field.setAttribute('aria-invalid', String(!ok));
    return ok ? cents : null;
  }
  function compare() {
    const a = parse(payment, false), b = parse(available, true);
    const output = tool.querySelector('output');
    if (a === null || b === null) {
      output.textContent = 'Enter a positive payment and an available amount of zero or more. Use up to seven digits and two decimals.';
      return;
    }
    const gap = Math.max(0, a - b);
    output.textContent = dollars.format(gap / 100) + ' per month, ' + dollars.format(gap * 12 / 100) + ' over 12 months';
  }
  tool.hidden = false;
  tool.addEventListener('input', compare);
  window.addEventListener('pageshow', compare);
  compare();
})();
