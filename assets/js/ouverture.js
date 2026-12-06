/* Ouverture de l'accueil (lot Claude)
 * - Le titre Z-TEAM en arc apparaît au coup de sabre (événement « samurai:coupe » de js/samurai-scroll.js),
 *   ou au plus tard après 5 s (repli). Repli CSS supplémentaire à 6 s si ce script ne se charge pas.
 * - Après l'ouverture, un voile se pose sur le tatami pour que les sections restent lisibles.
 * - Bouton pause : arrête le lent mouvement du fond (critère WCAG 2.2.2).
 */
(function () {
  'use strict';
  var html = document.documentElement;
  var ouvrir = function () { html.classList.add('ouvert'); };
  // Termine la séquence du samouraï (déchirure si la vidéo joue, sinon il disparaît) : jamais de titre sur le samouraï
  var finir = function () {
    if (window.SamuraiScroll && window.SamuraiScroll.finish) window.SamuraiScroll.finish();
    ouvrir();
  };
  document.addEventListener('samurai:coupe', ouvrir, { once: true });
  setTimeout(finir, 5000);

  var hero = document.getElementById('accueil');
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entrees) {
      var apres = !entrees[0].isIntersecting;
      html.classList.toggle('apres-hero', apres);
      if (apres) finir();
    }, { rootMargin: '-45% 0px 0px 0px' }).observe(hero);
  }

  var bouton = document.querySelector('.hero-pause');
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!bouton) return;
  var maj = function () { bouton.hidden = reduit.matches; };
  maj();
  if (reduit.addEventListener) reduit.addEventListener('change', maj);
  bouton.addEventListener('click', function () {
    var arret = !html.classList.contains('fond-arret');
    html.classList.toggle('fond-arret', arret);
    bouton.setAttribute('aria-pressed', String(arret));
    bouton.textContent = arret ? 'Lecture' : 'Pause';
    bouton.setAttribute('aria-label', arret ? 'Relancer le mouvement du fond' : 'Mettre en pause le mouvement du fond');
  });
})();
