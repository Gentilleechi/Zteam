// Révélations au défilement (lot Claude) : une classe .is-in posée une seule fois, transform/opacity uniquement.
(() => {
  document.documentElement.classList.add('js');
  const els = document.querySelectorAll('.reveal, .reveal-mask');
  if (!els.length) return;
  // Sur l'accueil, les navigateurs qui lient les animations au défilement prennent le relais (assets/css/immersif.css) :
  // pas d'observateur, l'état final est posé tout de suite.
  const scrollLie = document.body.classList.contains('accueil') && window.CSS && CSS.supports('animation-timeline: view()');
  if (scrollLie || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('is-in')); return;
  }
  // Un .reveal-mask est entièrement masqué par son clip-path tant qu'il n'est pas révélé : Chrome le juge alors
  // invisible. On observe donc son parent (cadre non masqué) et on révèle le masque qu'il contient.
  const cibles = new Map();
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
      (cibles.get(e.target) || []).forEach(el => el.classList.add('is-in'));
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -10% 0px', threshold: .12 });
  els.forEach(el => {
    el.style.transitionDelay = (el.dataset.delay || 0) + 'ms';
    const cible = el.classList.contains('reveal-mask') && el.parentElement ? el.parentElement : el;
    if (!cibles.has(cible)) cibles.set(cible, []);
    cibles.get(cible).push(el);
  });
  cibles.forEach((_, cible) => io.observe(cible));
})();
