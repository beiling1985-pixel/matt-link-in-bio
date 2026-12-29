// One visitor-controlled handoff. Keep the original links usable without JS.
(() => {
  'use strict';
  const phone = '+14704703871';
  const address = 'matt@beilingagency.com';
  const calendar = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ2n1hwwm4mWhf7whaZnfbpcGF3cYUKf08p1NcJvCdDRt2KWlV45FBESVoDs8M8b5Y09usIkGmfC?gv=true';
  const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Resolve from this file's own address so the links also work on pages inside learn/.
  const page = name => new URL(name, document.currentScript?.src || document.baseURI).href;
  const panel = document.createElement('dialog');
  if (typeof panel.showModal !== 'function') return;
  panel.className = 'ba-contact';
  panel.setAttribute('aria-labelledby','ba-title');
  panel.setAttribute('data-clarity-mask','true');
  panel.innerHTML = [
    '<button type="button" class="ba-x" aria-label="Close" autofocus>×</button>',
    '<div class="ba-label">Beiling Agency</div>',
    '<div class="ba-main">',
    '<h2 id="ba-title"></h2><p class="ba-intro">Choose how to reach our team. You can edit this message before sending.</p>',
    '<p class="ba-message"></p>',
    '<div class="ba-actions">',
    '<a class="ba-text" data-cta="contact-messages">Open Messages</a>',
    '<a class="ba-mail" data-cta="contact-email">Open email</a>',
    '</div>',
    '<div class="ba-call"><a href="tel:+14704703871">Call 470-470-3871</a></div>',
    '<p class="ba-hint">No app opened? Copy the details below.</p>',
    '<div class="ba-copy"><span>470-470-3871</span><button type="button" data-copy="phone">Copy number</button></div>',
    '<div class="ba-copy"><span>matt@beilingagency.com</span><button type="button" data-copy="email">Copy email</button></div>',
    '<div class="ba-copy"><button type="button" data-copy="draft">Copy message</button><span role="status"></span></div>',
    '<p class="ba-note">You decide whether to send. Leave out health, financial and policy details. A member of our team or an assistant, including an AI assistant, may respond. Message and data rates may apply. Reply STOP to opt out. <a href="'+page('privacy.html')+'">Privacy</a> <a href="'+page('terms.html')+'">Terms</a></p>',
    '</div>',
    '<div class="ba-times" hidden>',
    '<h2 id="ba-times-title" tabindex="-1">Schedule a call with our team</h2>',
    '<p>Matt Beiling will call the number you provide. Google emails you both once you book.</p>',
    '<div class="ba-help"><a data-cta="booking-external" href="'+calendar+'" target="_blank" rel="noopener noreferrer">Open in Google Calendar ↗</a></div>',
    '<div class="ba-calendar"></div>',
    '</div>'
  ].join('');
  const get = selector => panel.querySelector(selector);
  const status = get('[role="status"]');
  const message = get('.ba-message');
  const text = get('.ba-text');
  const email = get('.ba-mail');
  document.body.append(panel);
  const times = get('.ba-times');
  const slot = get('.ba-calendar');
  const main = get('.ba-main');
  const reference = document.body.dataset.creative?.toUpperCase();
  if (reference) {
    const tip = document.createElement('p');
    const copy = document.createElement('button');
    copy.type='button';
    copy.className='ba-back';
    copy.textContent='Copy '+reference;
    copy.addEventListener('click',async()=>{
      try { await navigator.clipboard.writeText(reference);copy.textContent='Copied '+reference; }
      catch { copy.textContent=reference; }
    });
    tip.append('Optional — paste this code under “Where did you find me?” so we know which link helped. ',copy);
    slot.before(tip);
  }
  function showTimes() {
    main.hidden = true;
    times.hidden = false;
    panel.classList.add('ba-booking');
    panel.setAttribute('aria-labelledby','ba-times-title');
    // Only connect to Google after the visitor asks to see real openings.
    const schedule = document.createElement('iframe');
    schedule.title = 'Book a 15-minute life insurance phone call in Google Calendar';
    schedule.referrerPolicy = 'no-referrer';
    schedule.src = calendar;
    slot.replaceChildren(schedule);
    panel.scrollTop = 0;
    get('#ba-times-title').focus({preventScroll:true});
  }
  function hideTimes() {
    slot.replaceChildren();
    main.hidden = false;
    times.hidden = true;
    panel.classList.remove('ba-booking');
    panel.setAttribute('aria-labelledby','ba-title');
    panel.scrollTop = 0;
  }
  const topicLink = document.querySelector('#contact a[data-cta="band"][href^="sms:"]');
  const topicLabel = topicLink?.lastChild;
  if (topicLabel?.nodeType === Node.TEXT_NODE) {
    const original = topicLabel.textContent;
    document.querySelectorAll('#contact [data-message]').forEach(button => {
      button.addEventListener('click', () => {
        topicLabel.textContent = /check my price/i.test(button.dataset.message) ? original : ' Contact our team';
      });
    });
  }
  let trigger;
  panel.addEventListener('close', () => {
    hideTimes();
    document.documentElement.classList.remove('ba-open');
    trigger?.focus({preventScroll:true});
  });
  panel.addEventListener('click', async event => {
    if (event.target.closest('.ba-x')) return panel.close();
    if (event.target === panel) {
      const r = panel.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close();
      return;
    }
    const btn = event.target.closest('[data-copy]');
    if (!btn) return;
    const node = btn.dataset.copy === 'draft' ? message : btn.parentElement.querySelector('span');
    try {
      await navigator.clipboard.writeText(node.textContent);
      status.textContent = 'Copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(node);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Selected. Use Copy.';
    }
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.metaKey ||
        event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    if (link.href === calendar && link.dataset.cta !== 'booking-external') {
      event.preventDefault();
      trigger = link;
      panel.showModal();
      document.documentElement.classList.add('ba-open');
      showTimes();
      return;
    }
    if (link.closest('dialog')) return;
    const mail = link.protocol === 'mailto:' && link.pathname === address;
    const sms = link.protocol === 'sms:' && link.pathname === phone;
    if (!sms && !mail) return;
    const draft = mail ? 'Hi Beiling Agency, I have a question about your website.' :
      new URL(link.href).searchParams.get('body') || 'Hi Beiling Agency, I have a question about life insurance.';
    const isPrice = !mail && /\bprice\b/i.test(draft);
    event.preventDefault();
    trigger = link;
    get('#ba-title').textContent = mail ? 'Email our team' : isPrice ? 'Get your exact price' : 'Contact our team';
    message.textContent = draft;
    text.hidden = mail;
    get('.ba-call').hidden = mail;
    get('[data-copy=phone]').parentElement.hidden = mail;
    text.href = 'sms:' + phone + (isAppleMobile ? '&body=' : '?body=') + encodeURIComponent(draft);
    const subject = mail ? 'Website inquiry' : isPrice ? 'Life insurance price request' : 'Insurance question';
    email.href = 'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(draft);
    status.textContent = '';
    panel.showModal();
    document.documentElement.classList.add('ba-open');
    panel.scrollTop = 0;
  });
})();
