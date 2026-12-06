// Menu mobile commun (lot Claude) : ouverture, Échap, défilement verrouillé, focus rendu au bouton.
(() => {
  document.documentElement.classList.add('js');
  const btn = document.querySelector('.menu-toggle'), panel = document.getElementById('menu-panel');
  if (!btn || !panel) return;
  const set = open => {
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Fermer' : 'Menu';
    panel.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) panel.querySelector('a')?.focus(); else btn.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  panel.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) set(false); });
  // lien de la page courante
  const here = location.pathname.replace(/index\.html$/, '');
  for (const a of document.querySelectorAll('.nav a, .menu-panel a')) {
    const p = new URL(a.href, location.href).pathname.replace(/index\.html$/, '');
    if (p === here && !a.hash) a.setAttribute('aria-current', 'page');
  }
})();
// En-tête transparent sur le héros de l'accueil, opaque ensuite
(() => {
  if (!document.body.classList.contains('accueil')) return;
  const f = () => document.body.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', f, { passive: true }); f();
})();
