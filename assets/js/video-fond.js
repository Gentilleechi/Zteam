// Vidéos de fond noir et blanc (lot Claude) : source adaptée à l'écran, pause hors écran,
// bouton pause (WCAG 2.2.2), image fixe seule si mouvement réduit, économie de données ou connexion lente.
(() => {
  const vids = document.querySelectorAll('video[data-src]');
  if (!vids.length) return;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const c = navigator.connection;
  const lent = c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
  if (mq.matches || lent) return; // l'affiche (poster) reste seule
  const mobile = matchMedia('(max-width: 768px)').matches;
  const btn = document.querySelector('.hero-pause');
  let arret = false; // pause choisie par le visiteur ou par le réglage système
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    for (const e of es) { const v = e.target; if (e.isIntersecting && !arret) v.play().catch(() => {}); else v.pause(); }
  }, { threshold: .1 }) : null;
  const tout = pause => { arret = pause; vids.forEach(v => pause ? v.pause() : v.play().catch(() => {}));
    if (btn) { btn.setAttribute('aria-pressed', String(pause)); btn.textContent = pause ? 'Lecture' : 'Pause'; btn.setAttribute('aria-label', pause ? 'Relancer la vidéo de fond' : 'Mettre la vidéo de fond en pause'); } };
  for (const v of vids) {
    v.src = (mobile && v.dataset.srcMobile) || v.dataset.src;
    v.muted = true; v.loop = true; v.playsInline = true;
    if (io) io.observe(v); else v.play().catch(() => {});
  }
  if (btn) { btn.hidden = false; btn.addEventListener('click', () => tout(!arret)); }
  mq.addEventListener('change', m => { if (m.matches) tout(true); }); // réglage changé en cours de visite
})();
