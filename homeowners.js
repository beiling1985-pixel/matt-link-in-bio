(() => {
  'use strict';

  // Keep the fixed example separate from the planner. Only public text is
  // ever passed to a phone app or clipboard, even on the worksheet page.
  const example = document.querySelector('#example');
  if (example) {
    const panes = example.querySelectorAll('.pane');
    const periods = example.querySelectorAll('[data-period]');
    function showPeriod(selected) {
      const months = Number(selected.dataset.period);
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

