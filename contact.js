// One visitor-controlled handoff. Keep the original links usable without JS.
(() => {
  'use strict';
  const phone = '+14704703871';
  const address = 'beiling1985@gmail.com';
  const calendar = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ2n1hwwm4mWhf7whaZnfbpcGF3cYUKf08p1NcJvCdDRt2KWlV45FBESVoDs8M8b5Y09usIkGmfC?gv=true';
  const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const panel = document.createElement('dialog');
  if (typeof panel.showModal !== 'function') return;
  panel.className = 'ba-contact';
  panel.setAttribute('aria-labelledby','ba-title');
  panel.setAttribute('data-clarity-mask','true');
  panel.innerHTML = [
    '<button type="button" class="ba-x" aria-label="Close" autofocus>×</button>',
    '<div class="ba-label">Beiling Agency</div>',
    '<div class="ba-main">',
    '<h2 id="ba-title"></h2><p class="ba-intro"></p>',
    '<div class="ba-price" hidden>',
    '<div class="ba-example"></div>',
    '<p class="ba-disclosure">These examples are for planning only. Your quote may be higher or lower depending on your health, age, state, tobacco use and insurer. Coverage requires approval.</p>',
    '<a class="ba-book" data-cta="price-book" rel="noreferrer" href="'+calendar+'">Book 15 minutes with Matt <span aria-hidden="true">→</span></a>',
    '<div class="ba-help"><button type="button" class="ba-skip">Text or email Matt</button><a class="ba-plan" href="family-life-insurance.html#planner">How much do I need?</a></div>',
    '<h3 class="ba-personal" tabindex="-1">Ask for a personal quote</h3>',
    '</div>',
    '<p class="ba-message"></p>',
    '<div class="ba-actions">',
    '<a class="ba-text" data-cta="contact-messages">Open Messages</a>',
    '<a class="ba-mail" data-cta="contact-email">Open email</a>',
    '</div>',
    '<div class="ba-call"><a href="tel:+14704703871">Call 470-470-3871</a></div>',
    '<p class="ba-hint">No app opened? Copy the details below.</p>',
    '<div class="ba-copy"><span>470-470-3871</span><button type="button" data-copy="phone">Copy number</button></div>',
    '<div class="ba-copy"><span>beiling1985@gmail.com</span><button type="button" data-copy="email">Copy email</button></div>',
    '<div class="ba-copy"><button type="button" data-copy="draft">Copy message</button><span role="status"></span></div>',
    '<p class="ba-note">You decide whether to send. Leave out health, financial and policy details. Matt or an assistant, including an AI assistant, may respond. Message and data rates may apply. Reply STOP to opt out. <a href="privacy.html">Privacy</a></p>',
    '</div>',
    '<div class="ba-times" hidden>',
    '<h2 id="ba-times-title" tabindex="-1">Choose a time with Matt</h2>',
    '<p>Matt will call the number you provide. Google emails you both once you book.</p>',
    '<div class="ba-help"><button type="button" class="ba-back">Back to prices</button><a data-cta="booking-external" href="'+calendar+'" target="_blank" rel="noopener noreferrer">Open in Google Calendar ↗</a></div>',
    '<div class="ba-calendar"></div>',
    '</div>'
  ].join('');
  const get = selector => panel.querySelector(selector);
  const status = get('[role="status"]');
  const message = get('.ba-message');
  const text = get('.ba-text');
  const email = get('.ba-mail');
  document.body.append(panel);
  const price = get('.ba-price');
  const example = get('.ba-example');
  const times = get('.ba-times');
  const slot = get('.ba-calendar');
  const main = get('.ba-main');
  const back = get('.ba-back');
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
    tip.append('Optional — paste this code under “Where did you find me?” so I know which link helped. ',copy);
    slot.before(tip);
  }
  const plan = get('.ba-plan');
  let frame;
  // A separate opaque origin keeps age and example results outside site analytics.
  function startExamples() {
    frame = document.createElement('iframe');
    frame.title = 'Explore example monthly term life prices by age';
    frame.sandbox = 'allow-scripts allow-popups allow-popups-to-escape-sandbox';
    frame.referrerPolicy = 'no-referrer';
    frame.src = 'term-examples.html';
    example.replaceChildren(frame);
  }
  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== 'null' ||
        event.data?.kind !== 'ba-size' || !Number.isInteger(event.data.height)) return;
    frame.style.height = Math.min(800, Math.max(130,event.data.height)) + 'px';
  });
  get('.ba-skip').addEventListener('click', () => {
    get('.ba-personal').focus({preventScroll:true});
    panel.scrollTop = get('.ba-personal').offsetTop - 18;
  });
  if (document.getElementById('planner')) {
    plan.href = '#planner';
    plan.addEventListener('click', () => panel.close());
  } else {
    const source = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
    if (document.body.dataset.channel && source) plan.search = '?utm_source=' + encodeURIComponent(source) + (reference ? '&utm_content='+reference.toLowerCase() : '');
  }
  function showTimes(fromPrice) {
    main.hidden = true;
    times.hidden = false;
    back.hidden = !fromPrice;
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
  back.addEventListener('click', () => {
    hideTimes();
    get('.ba-book').focus();
  });
  const topicLink = document.querySelector('#contact a[data-cta="band"][href^="sms:"]');
  const topicLabel = topicLink?.lastChild;
  if (topicLabel?.nodeType === Node.TEXT_NODE) {
    const original = topicLabel.textContent;
    document.querySelectorAll('#contact [data-message]').forEach(button => {
      button.addEventListener('click', () => {
        topicLabel.textContent = /check my price/i.test(button.dataset.message) ? original : ' Contact Matt';
      });
    });
  }
  let trigger;
  panel.addEventListener('close', () => {
    hideTimes();
    frame = null;
    example.replaceChildren();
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
    if (!link || link.classList.contains('ba-pricetop') || event.defaultPrevented || event.metaKey ||
        event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    if (link.href === calendar && link.dataset.cta !== 'booking-external') {
      event.preventDefault();
      const fromPrice = link === get('.ba-book');
      if (!fromPrice) {
        trigger = link;
        panel.showModal();
        document.documentElement.classList.add('ba-open');
      }
      showTimes(fromPrice);
      return;
    }
    if (link.closest('dialog')) return;
    const priceButton = /check my price/i.test(link.textContent);
    const mail = link.protocol === 'mailto:' && link.pathname === address;
    const sms = link.protocol === 'sms:' && link.pathname === phone;
    if (!sms && !priceButton && !mail) return;
    const first = document.querySelector('#contact [data-message]');
    const draft = mail ? 'Hi Matt, I have a question about the Beiling Agency website.' :
      (sms ? new URL(link.href).searchParams.get('body') : first?.dataset.message) || 'Hi Matt, I have a question about life insurance.';
    const isPrice = !mail && (priceButton || /check my price/i.test(draft));
    event.preventDefault();
    trigger = link;
    price.hidden = !isPrice;
    get('#ba-title').textContent = mail ? 'Email Matt' : isPrice ? 'What might it cost?' : 'Contact Matt';
    get('.ba-intro').textContent = isPrice ?
      'See sample prices without sharing your contact info. Your age stays on this device.' :
      'Choose how to reach Matt. You can edit this message before sending.';
    message.textContent = draft;
    text.hidden = mail;
    get('.ba-call').hidden = mail;
    get('[data-copy=phone]').parentElement.hidden = mail;
    text.href = 'sms:' + phone + (isAppleMobile ? '&body=' : '?body=') + encodeURIComponent(draft);
    const subject = mail ? 'Website inquiry' : isPrice ? 'Life insurance price request' : 'Insurance question';
    email.href = 'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(draft);
    status.textContent = '';
    panel.showModal();
    if (isPrice) startExamples();
    document.documentElement.classList.add('ba-open');
    panel.scrollTop = 0;
  });
})();
