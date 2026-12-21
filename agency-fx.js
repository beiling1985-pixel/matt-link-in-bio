// Reveal content only when the browser supports it. Without JS everything stays visible.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window && !reduced.matches) {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    }, {rootMargin:'0px 0px -10% 0px'});
    document.querySelectorAll('.rv').forEach(el => io.observe(el));
    document.body.classList.add('reveal');
  }
  const dock = document.querySelector('.dock');
  const contact = document.getElementById('contact');
  const small = matchMedia('(max-width: 900px)');
  function updateDock() {
    const show = small.matches && scrollY > innerHeight * .7 &&
      contact.getBoundingClientRect().top >= innerHeight &&
      !document.activeElement.matches('input, textarea, select');
    dock.toggleAttribute('inert', !show);
    dock.classList.toggle('show', show);
  }
  for (const event of ['scroll','resize','focusin','focusout','pageshow'])
    addEventListener(event, updateDock, {passive:true});
  updateDock();
})();

// Keep the optional file inert until the site owner enables the portrait.
document.querySelectorAll('.hero-photo:not([hidden]) template').forEach(slot => {
  slot.replaceWith(slot.content);
});
