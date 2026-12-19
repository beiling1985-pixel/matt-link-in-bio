(() => {
  'use strict';

  const toggle = document.querySelector('.nav-toggle');
  if (toggle) {
    const header = toggle.closest('header');
    const setOpen = open => {
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.hidden = false;
    header.classList.add('mobile-ready');
    document.addEventListener('click', event => {
      if (toggle.contains(event.target)) setOpen(toggle.getAttribute('aria-expanded') !== 'true');
      else if (!header.contains(event.target) || event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && header.classList.contains('menu-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    header.addEventListener('focusout', event => {
      if (!header.contains(event.relatedTarget)) setOpen(false);
    });
    window.addEventListener('pageshow', () => setOpen(false));
  }

  const scene = document.querySelector('.sky-control');
  if (scene) {
    scene.hidden = false;
    scene.addEventListener('click', () => {
      const night = scene.closest('.homestead').classList.toggle('dusk');
      scene.querySelector('span').textContent = night ? 'See daylight' : 'See dusk';
    });
  }

  const picker = document.querySelector('.route-picker');
  if (picker) {
    const routes = Array.from(picker.querySelectorAll('[data-choice]'));
    const choose = active => {
      routes.forEach(button => {
        button.setAttribute('aria-pressed', String(active === button));
        document.getElementById(button.dataset.choice).hidden = button !== active;
      });
    };
    const fromLink = () => {
      const deepLink = routes.find(button => location.hash === '#' + button.dataset.choice);
      if (deepLink) choose(deepLink);
    };
    choose(routes[0]);
    fromLink();
    window.addEventListener('hashchange', fromLink);
    routes.forEach(button => button.addEventListener('click', () => choose(button)));
    picker.hidden = false;
  }

  const printGuide = document.querySelector('.print-guide');
  if (printGuide) {
    printGuide.hidden = false;
    printGuide.addEventListener('click', () => window.print());
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!motion.matches && 'IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('arrive');
        reveal.unobserve(entry.target);
      });
    });
    document.querySelectorAll('.rows a, .guide-ref a, .split h2, .plan label').forEach(el => reveal.observe(el));
  }

  // Keep the fixed example separate from the planner. Only public text is
  // ever passed to a phone app or clipboard, even on the worksheet page.
  const example = document.querySelector('#example');
  if (example) {
    const panes = example.querySelectorAll('.pane');
    const periods = example.querySelectorAll('[data-period]');
    function showPeriod(selected) {
      if (!['6', '12', '24'].includes(selected.dataset.period)) return;
      const months = Number(selected.dataset.period);
      document.querySelectorAll('a[href^="home-payment-planner.html"]').forEach(link => {
        const url = new URL(link.href);
        url.hash = 'months-' + months;
        link.setAttribute('href', 'home-payment-planner.html' + url.search + url.hash);
      });
      example.dataset.duration = selected.dataset.period;
      periods.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
      panes.forEach((pane, i) => pane.classList.toggle('filled', i < months));
      example.querySelector('.example-total').textContent =
        (1600 * months).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
      example.querySelector('.example-count').textContent = months + ' months';
    }
    periods.forEach(button => button.addEventListener('click', () => showPeriod(button)));
    example.querySelector('.periods').hidden = false;
  }

  const checklist = document.querySelector('.plan');
  if (checklist) {
    const boxes = checklist.querySelectorAll('input[type="checkbox"]');
    const progress = checklist.querySelector('[role="status"]');
    function updateProgress() {
      const checked = Array.from(boxes).filter(box => box.checked).length;
      progress.textContent = checked + ' of ' + boxes.length + ' ready';
    }
    checklist.addEventListener('change', updateProgress);
    window.addEventListener('pageshow', updateProgress);
    updateProgress();
  }

  const panel = document.querySelector('#contact');
  if (!panel) return;
  const draft = panel.querySelector('.draft');
  const textLink = panel.querySelector('.pill');
  const questions = panel.querySelectorAll('button[data-message]');
  const status = panel.querySelector('[role="status"]');
  const copy = panel.querySelector('.copy-draft');
  const base = textLink.href.split('?')[0];
  questions.forEach(button => button.addEventListener('click', () => {
    questions.forEach(choice => choice.setAttribute('aria-pressed', String(button === choice)));
    draft.textContent = button.dataset.message;
    textLink.href = base + '?body=' + encodeURIComponent(draft.textContent);
    status.textContent = '';
  }));
  panel.querySelector('.topics').hidden = false;
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const message = draft.textContent;
      try {
        await navigator.clipboard.writeText(message);
        if (message === draft.textContent) status.textContent = 'Question copied. Nothing was sent.';
      } catch {
        status.textContent = 'Select the question above to copy it manually.';
      }
    });
  }
})();

