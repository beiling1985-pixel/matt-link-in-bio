// Retired page: go to its new home right away and keep ?ref= partner tags and #anchors. The meta refresh in the
// page does the same move (without the query) when scripts are off.
(() => {
  'use strict';
  const to = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
  if (!to || !/^https:\/\/beilingagency\.com\//.test(to)) return;
  const ref = PARTNER_REF.read(location.search);
  location.replace(new URL(to).pathname + (ref ? '?ref=' + ref : '') + location.hash);
})();
