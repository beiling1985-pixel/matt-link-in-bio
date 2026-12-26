// A partner's link can carry a short tag, such as ?ref=canton-ask. It names the partner, never the visitor.
const PARTNER_REF = (() => {
  'use strict';
  // Anything shaped like an email address or a phone number is dropped, not cleaned.
  const clean = raw => {
    const v = String(raw ?? '');
    if (v.includes('@') || v.replace(/\D/g, '').length > 6) return '';
    return v.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 40).replace(/^[-_]+|[-_]+$/g, '');
  };
  const read = search => { const p = new URLSearchParams(search); return ['ref', 'src', 'partner'].map(k => clean(p.get(k))).find(Boolean) || ''; };
  const add = (href, base, ref) => { const u = new URL(href, base); u.searchParams.set('ref', ref); return u.href; };
  return { clean, read, add };
})();
// Keep the tag on the way to the price tool.
(() => {
  const ref = PARTNER_REF.read(location.search); if (!ref) return;
  for (const a of document.querySelectorAll('a[href]'))
    if (a.origin === location.origin && a.pathname === '/price/') a.href = PARTNER_REF.add(a.href, location.href, ref);
})();
