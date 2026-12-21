// One visitor-controlled handoff. Keep the original links usable without JS.
(() => {
  'use strict';
  const phone = '+14704703871';
  const address = 'beiling1985@gmail.com';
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
    '<h2 id="ba-title"></h2><p class="ba-intro"></p>',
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
    '<p class="ba-note">You decide whether to send. Leave out health, financial and policy details. Matt or an assistant, including an AI assistant, may respond. Message and data rates may apply. Reply STOP to opt out. <a href="privacy.html">Privacy</a></p>'
  ].join('');
  const get = selector => panel.querySelector(selector);
  const status = get('[role="status"]');
  const message = get('.ba-message');
  const text = get('.ba-text');
  const email = get('.ba-mail');
  document.body.append(panel);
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
    if (!link || link.closest('dialog') || event.defaultPrevented || event.metaKey ||
        event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    const priceButton = /check my price/i.test(link.textContent);
    const mail = link.protocol === 'mailto:' && link.pathname === address;
    const sms = link.protocol === 'sms:' && link.pathname === phone;
    if (!sms && !priceButton && !mail) return;
    const first = document.querySelector('#contact [data-message]');
    const draft = mail ? 'Hi Matt, I have a question about the Beiling Agency website.' :
      (sms ? new URL(link.href).searchParams.get('body') : first?.dataset.message) || 'Hi Matt, I have a question about life insurance.';
    const isPrice = /check my price/i.test(draft);
    event.preventDefault();
    trigger = link;
    get('#ba-title').textContent = mail ? 'Email Matt' : isPrice ? 'Request a price' : 'Contact Matt';
    get('.ba-intro').textContent = isPrice ?
      'Ask Matt for a personalized quote. You can add your state and edit the message in your app.' :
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
    document.documentElement.classList.add('ba-open');
    panel.scrollTop = 0;
  });
})();
