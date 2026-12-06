// Révélations au défilement (lot Claude) : une classe .is-in posée une seule fois, transform/opacity uniquement.
(() => {
  document.documentElement.classList.add('js');
  const els = document.querySelectorAll('.reveal, .reveal-mask');
  if (!els.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('is-in')); return;
  }
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px', threshold: .12 });
  els.forEach((el, i) => { el.style.transitionDelay = (el.dataset.delay || 0) + 'ms'; io.observe(el); });
})();
