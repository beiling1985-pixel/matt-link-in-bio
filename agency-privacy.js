// No tracker, beacon or third-party request until an affirmative choice.
// The project runs on the public guides only and never on the private ICL app.
(() => {
  'use strict';
  const id = window.CLARITY_ID;
  const footer = document.querySelector('footer');
  if (!id || !/^[a-z0-9]+$/i.test(id) || !footer || navigator.globalPrivacyControl === true) return;
  const key = 'beiling:site-analytics:v1';
  const read = () => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const save = choice => {
    try { localStorage.setItem(key,choice); } catch { /* Session only */ }
  };
  // Never pass arbitrary query strings, link fragments or personal data through an analytics URL.
  const allowed = ['facebook','instagram','facebook-reel','instagram-reel','text','email','linkedin','youtube','partner','newsletter','chatgpt.com','bing','google'];
  const safe = () => !location.hash && [...new URLSearchParams(location.search)].every(([k,v]) =>
    k === 'utm_source' && allowed.includes(v.toLowerCase()));
  let started = false;
  function loadClarity() {
    if (started || !safe() || document.body.dataset.recording === 'off') return;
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
  section.innerHTML = '<p>Help improve these guides? With your permission Microsoft Clarity uses cookies, heatmaps and session recordings to show how people use this site. Price checks are counted by channel. Your age stays private. Planner entries are masked. <a href="/privacy.html#analytics">Privacy details</a></p>' +
    '<button type="button" data-pref="allow">Allow analytics</button> <button type="button" data-pref="deny">No thanks</button>';
  const change = document.createElement('button');
  change.type = 'button';
  change.className = 'analytics-change';
  change.textContent = 'Analytics choices';
  footer.before(section, change);
  function show(open) {
    section.hidden = !open;
    change.hidden = open;
  }
  const initial = read();
  show(initial !== 'allow' && initial !== 'deny');
  if (initial === 'allow') loadClarity();
  change.addEventListener('click', () => {
    show(true);
    section.querySelector('button').focus();
  });
  section.addEventListener('click', e => {
    const choice = e.target.closest('[data-pref]')?.dataset.pref;
    if (!['allow','deny'].includes(choice)) return;
    save(choice);
    show(false);
    change.focus();
    if (choice === 'allow') loadClarity();
    else if (started) {
      window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});
      location.reload();
    }
  });
  window.addEventListener('storage',e => {
    if ((e.key === key || !e.key) && started && read() !== 'allow') location.reload();
  });
})();
