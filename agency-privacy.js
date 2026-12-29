// Count broad actions on the public site. Clarity and session attribution are opt-in.
(() => {
  'use strict';
  const id = window.CLARITY_ID;
  const footer = document.querySelector('footer');
  const restricted = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' ||
    window.doNotTrack === '1' || navigator.msDoNotTrack === '1' || navigator.webdriver;
  if (!footer || restricted()) return;
  const key = 'beiling:site-analytics:v1';
  const read = () => {
    try { return localStorage.getItem(key); } catch { return 'deny'; }
  };
  const save = choice => {
    try { localStorage.setItem(key,choice); return true; } catch { return false; }
  };
  let choice = read();
  const eligible = () => !restricted() && [null,'basic','allow'].includes(choice);
  // Neither an arbitrary page path nor a link destination can leave the page.
  function group(path) {
    if (['/','/index.html'].includes(path)) return 'home';
    if (/^\/price(?:\/|$)/.test(path)) return 'price';
    if (path.startsWith('/learn/')) return 'guides';
    if (/^\/(?:free-resources|home-payment-planner|beneficiary-organizer|emergency-binder|family-protection)\.html$/.test(path)) return 'resources';
    if (/^\/(?:privacy|terms|license|matt-beiling)\.html$/.test(path)) return 'about';
    return 'insurance';
  }
  // Only a fixed label. Never send a referrer, query, campaign ID or unrecognized parameter.
  function channel() {
    const tags = new URLSearchParams(location.search).getAll('utm_source');
    const tag = tags[0]?.toLowerCase();
    if (tags.length === 1 && allowed.includes(tag)) return tag;
    if (!document.referrer) return 'direct';
    try {
      const {hostname:host,protocol} = new URL(document.referrer);
      if (!['http:','https:'].includes(protocol)) return 'direct';
      const groups = {
        internal:['beilingagency.com'],gemini:['gemini.google.com'],email:['mail.google.com','outlook.live.com','outlook.office.com'],
        google:['google.com','google.ca','google.co.uk'],bing:['bing.com'],facebook:['facebook.com','fb.com'],
        instagram:['instagram.com'],tiktok:['tiktok.com'],linkedin:['linkedin.com','lnkd.in'],youtube:['youtube.com','youtu.be'],
        'chatgpt.com':['chatgpt.com','chat.openai.com'],'claude.ai':['claude.ai'],
        'perplexity.ai':['perplexity.ai'],copilot:['copilot.microsoft.com']
      };
      for (const [label,domains] of Object.entries(groups))
        if (domains.some(domain=>host===domain||host.endsWith('.'+domain))) return label;
      return 'other';
    } catch { return 'direct'; }
  }
  function totals() {
    const canonical = document.querySelector('link[rel="canonical"]')?.href;
    if (!['beilingagency.com','www.beilingagency.com'].includes(location.hostname) ||
        !canonical || canonical.endsWith('/404.html') ||
        typeof fetch !== 'function') return;
    const page = group(location.pathname), source = channel();
    function count(action, from = source) {
      if (!eligible()) return;
      try {
        fetch('https://icl-agent-api.onrender.com/v1/public/site-count', {
          method:'POST', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
          cache:'no-store', keepalive:true, headers:{'Content-Type':'text/plain;charset=UTF-8'},
          body:page + ':' + action + ':' + from
        }).then(r => {
          // Until the counting service knows a newer label, keep the count under "other" instead of losing it.
          if (r.status === 400 && from.startsWith('tiktok')) count(action,'other');
        }).catch(() => {});
      } catch { /* All controls work independently of the counter. */ }
    }
    function view() {
      if (document.visibilityState !== 'visible' || document.prerendering) return;
      document.removeEventListener('visibilitychange',view);
      document.removeEventListener('prerenderingchange',view);
      count('view');
    }
    document.addEventListener('visibilitychange',view);
    document.addEventListener('prerenderingchange',view);
    view();
    if (page === 'price') document.addEventListener('price-used',() => count('estimate'),{once:true});
    document.addEventListener('click',event => {
      if (!event.isTrusted || !eligible()) return;
      const link = event.target.closest?.('a[href],button[data-copy],button.copy-page,button.copy-sms,button#copy,button#bar-check,button#again');
      if (!link || link.closest('.analytics-choice,.analytics-change')) return;
      if (link.tagName === 'BUTTON') {
        if (page === 'price' && ['again','bar-check'].includes(link.id))
          return count(document.getElementById('tool')?.dataset.view === 'show' ? 'link' : 'price');
        return count('copy');
      }
      if (link.hasAttribute('download') || /\.pdf$/i.test(link.pathname)) return count('download');
      if (link.protocol === 'tel:') return count('call');
      if (link.protocol === 'sms:' || link.protocol === 'mailto:') {
        // The first tap can open our contact chooser. Count an app link only when selected.
        // Editable drafts bypass the chooser. These are app-link taps, not delivery receipts.
        const direct = ['smsSend','sendText','sendEmail'].includes(link.id);
        if (!direct && !link.closest('.ba-contact') && document.querySelector('.ba-contact') &&
            !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) return count('contact');
        return count(link.protocol === 'sms:' ? 'text' : 'email');
      }
      if (link.hostname === 'calendar.google.com') return count(link.closest('.ba-contact') ? 'calendar' : 'booking');
      if (link.hostname === location.hostname && group(link.pathname) === 'price' && page !== 'price') return count('price');
      count('link');
    },true);
  }
  // Never pass arbitrary query strings, link fragments or personal data through an analytics URL.
  const allowed = ['facebook','instagram','facebook-reel','instagram-reel','text','email','linkedin','youtube','partner','newsletter','chatgpt.com','bing','google','tiktok','tiktok-bio'];
  const safe = () => !location.hash && [...new URLSearchParams(location.search)].every(([k,v]) =>
    k === 'utm_source' && allowed.includes(v.toLowerCase()));
  totals();
  let started = false;
  function loadClarity() {
    if (started || choice !== 'allow' || !eligible() || !id || !/^[a-z0-9]+$/i.test(id) ||
        !safe() || document.body.dataset.recording === 'off') return;
    started = true;
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consentv2', {ad_Storage:'denied',analytics_Storage:'granted'});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.clarity.ms/tag/' + id;
    document.head.appendChild(script);
    // Only a fixed action and its authored location. Never send the link or form content.
    document.addEventListener('click', e => {
      const action = e.target.closest('a[href^="sms:"],a[href^="tel:"],[data-cta]');
      if (!action || !window.clarity || !started) return;
      const kind = action.closest('.ba-contact') && action.protocol === 'sms:' ? 'text' : action.closest('.ba-contact') && action.protocol === 'mailto:' ? 'email' : action.protocol === 'tel:' ? 'call' : 'cta';
      const tag = action.dataset.cta || 'other';
      if (/^[a-z][-a-z0-9]{0,48}$/.test(tag)) window.clarity('event', kind + '_' + tag);
    });

  }
  const section = document.createElement('section');
  section.className = 'analytics-choice';
  section.setAttribute('aria-label','Optional site analytics');
  section.innerHTML = '<p>We count page views and clicks without visitor IDs. You can turn off all counts or allow optional Microsoft Clarity cookies, heatmaps and recordings on guides, plus price checks by source. Price answers stay on this device. <a href="/privacy.html#analytics">Privacy details</a></p>' +
    '<button type="button" data-pref="deny">Turn off all analytics</button> <button type="button" data-pref="basic">Basic counts only</button> <button type="button" data-pref="allow">Allow optional analytics</button>';
  const change = document.createElement('button');
  change.type = 'button';
  change.className = 'analytics-change';
  change.textContent = 'Analytics choices';
  footer.before(section, change);
  function show(open) {
    section.hidden = !open;
    change.hidden = open;
  }
  show(false);
  if (choice === 'allow') loadClarity();
  change.addEventListener('click', () => {
    show(true);
    section.querySelector('button').focus();
  });
  section.addEventListener('click', e => {
    const next = e.target.closest('[data-pref]')?.dataset.pref;
    if (!['allow','deny','basic'].includes(next)) return;
    choice = save(next) ? next : 'deny';
    show(false);
    change.focus();
    if (choice === 'allow') loadClarity();
    else if (started) {
      window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});
      location.reload();
    }
  });
  function refresh() {
    choice = read();
    if (started && (choice !== 'allow' || restricted())) {
      window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});
      location.reload();
    }
  }
  window.addEventListener('storage',e => { if (e.key === key || !e.key) refresh(); });
  window.addEventListener('pageshow',e => { if (e.persisted) refresh(); });
})();
