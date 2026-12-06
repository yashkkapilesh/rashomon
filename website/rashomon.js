(() => {
  const buttons = [...document.querySelectorAll('[data-rashomon-run]')];
  const frame = document.getElementById('rashomon-report');
  const caption = document.getElementById('rashomon-caption');
  const full = document.getElementById('rashomon-open');
  for (const button of buttons) button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    frame.setAttribute('src', button.dataset.reportSrc);
    frame.setAttribute('title', 'Rashomon — ' + button.querySelector('span').textContent);
    caption.textContent = button.dataset.caption;
    full.setAttribute('href', button.dataset.reportSrc);
  });
})();
