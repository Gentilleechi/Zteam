// Menu mobile commun (lot Claude) : ouverture, Échap, défilement verrouillé, focus rendu au bouton.
(() => {
  document.documentElement.classList.add('js');
  const btn = document.querySelector('.menu-toggle'), panel = document.getElementById('menu-panel');
  if (!btn || !panel) return;
  const fond = document.querySelectorAll('.skip, .site-header .wrap > :not(.menu-toggle), main, footer, .hero-media');
  const set = open => {
    for (const element of fond) element.inert = open;
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Fermer' : 'Menu';
    panel.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) panel.querySelector('a')?.focus(); else btn.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  panel.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => {
    if (!panel.classList.contains('open')) return;
    if (e.key === 'Escape') return set(false);
    if (e.key !== 'Tab') return;
    // Le focus reste dans le bouton et le panneau tant que le menu est ouvert
    const f = [btn, ...panel.querySelectorAll('a,button')], i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
  // Passage en largeur bureau menu ouvert : on ferme et on libère le défilement
  matchMedia('(min-width: 1024px)').addEventListener('change', m => {
    if (m.matches && panel.classList.contains('open')) {
      set(false);
      document.querySelector('.nav a')?.focus({ preventScroll: true });
    }
  });
  document.documentElement.classList.add('menu-pret');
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
