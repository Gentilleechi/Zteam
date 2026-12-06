// Vidéos de fond noir et blanc (lot Claude) : source adaptée à l'écran, pause hors écran,
// image fixe seule si mouvement réduit, économie de données ou connexion lente.
(() => {
  const vids = document.querySelectorAll('video[data-src]');
  if (!vids.length) return;
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const c = navigator.connection;
  const lent = c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
  if (reduit || lent) return; // l'affiche (poster) reste seule
  const mobile = matchMedia('(max-width: 768px)').matches;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    for (const e of es) { const v = e.target; if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }
  }, { threshold: .1 }) : null;
  for (const v of vids) {
    v.src = (mobile && v.dataset.srcMobile) || v.dataset.src;
    v.muted = true; v.loop = true; v.playsInline = true;
    if (io) io.observe(v); else v.play().catch(() => {});
  }
})();
