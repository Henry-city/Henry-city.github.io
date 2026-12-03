(() => {
  'use strict';
  const section = document.querySelector('#research');
  const carousel = section.querySelector('.research-carousel');
  const slides = [...carousel.querySelectorAll('.publication')];
  const controls = section.querySelector('.research-controls');
  const current = controls.querySelector('.research-current');
  const total = controls.querySelector('.research-total');
  const status = section.querySelector('.research-status');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let animation;

  function show(index, direction = 0) {
    animation?.cancel();
    active = (index + slides.length) % slides.length;
    // Both slides retain their grid space, keeping the page height steady.
    slides.forEach((slide, position) => {
      const selected = position === active;
      slide.classList.toggle('is-active', selected);
      slide.setAttribute('aria-hidden', String(!selected));
      slide.inert = !selected;
    });
    current.textContent = String(active + 1).padStart(2, '0');
    status.textContent = `${active + 1} of ${slides.length}: ${slides[active].dataset.publication}`;
    if (direction && !reducedMotion.matches) {
      animation = slides[active].animate([
        { opacity: 0, transform: `translateX(${direction * 24}px)` },
        { opacity: 1, transform: 'translateX(0)' }
      ], { duration: 360, easing: 'cubic-bezier(.2,.65,.3,1)' });
    }
  }

  controls.querySelector('.research-prev').addEventListener('click', () => show(active - 1, -1));
  controls.querySelector('.research-next').addEventListener('click', () => show(active + 1, 1));
  document.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.defaultPrevented || event.repeat ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!document.documentElement.classList.contains('research-active') || document.querySelector('dialog[open]')) return;
    if (event.target.closest('input, textarea, select, [contenteditable], [role="slider"], #cv')) return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    show(active + direction, direction);
  });

  total.textContent = `/ ${String(slides.length).padStart(2, '0')}`;
  carousel.classList.add('is-ready');
  show(0);
  controls.hidden = slides.length < 2;
})();
