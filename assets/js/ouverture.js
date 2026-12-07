/* Ouverture de l'accueil (sprint 03)
 * - La vidéo officielle (samouraï, coup de sabre en croix, déchirure, galion dans la tempête) joue une fois, muette,
 *   en plein écran, devant le tatami historique.
 * - Juste avant son fondu au noir (≈ 7 s), elle s'efface : le tatami apparaît et le titre Z-TEAM frappe (classe « ouvert »).
 *   Jamais d'écran noir : le tatami est toujours derrière, et l'affiche (1re image) couvre l'attente du chargement.
 * - Replis : mouvement réduit ou données économisées → pas de vidéo ; vidéo bloquée → ouverture après 9 s ;
 *   défilement sous l'ouverture → ouverture immédiate. Repli CSS à 10 s si ce script ne se charge pas.
 * - Bouton pause : arrête la vidéo et le lent mouvement du fond (critère WCAG 2.2.2).
 */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  var portrait = window.matchMedia('(max-aspect-ratio: 4/5)');
  var economie = navigator.connection && navigator.connection.saveData;
  var video = document.querySelector('.ouverture-video video');
  var FIN = 7.0; // secondes : le galion est encore net, le fondu au noir de la vidéo n'a pas commencé

  var retirer = function () {
    if (!video) return;
    var v = video; video = null;
    setTimeout(function () { v.pause(); v.removeAttribute('src'); v.load(); }, 1200);
  };
  var ouvrir = function () {
    if (html.classList.contains('ouvert')) return;
    html.classList.add('ouvert');
    retirer();
  };

  if (!video || reduit.matches || economie) {
    html.classList.add('sans-video');
    if (video) { video.removeAttribute('autoplay'); video.preload = 'none'; }
    ouvrir();
  } else {
    video.src = video.getAttribute(portrait.matches ? 'data-src-mobile' : 'data-src');
    video.muted = true;
    var lancer = video.play();
    if (lancer && lancer.catch) lancer.catch(ouvrir); // lecture automatique refusée : on ouvre sur le tatami
    video.addEventListener('playing', function () { html.classList.add('video-joue'); }, { once: true });
    video.addEventListener('timeupdate', function () { if (video && video.currentTime >= FIN) ouvrir(); });
    video.addEventListener('ended', ouvrir);
    video.addEventListener('error', ouvrir);
    setTimeout(ouvrir, 9000);
  }

  var hero = document.getElementById('accueil');
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entrees) {
      var apres = !entrees[0].isIntersecting;
      html.classList.toggle('apres-hero', apres);
      if (apres) ouvrir();
    }, { rootMargin: '-45% 0px 0px 0px' }).observe(hero);
  }

  // Flèches du rail « La saison » (souris) : défilement d'environ un écran de photos
  var rail = document.querySelector('.saison-rail');
  document.querySelectorAll('.rail-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      if (rail) rail.scrollBy({ left: Number(b.dataset.rail) * rail.clientWidth * 0.8, behavior: reduit.matches ? 'auto' : 'smooth' });
    });
  });

  var bouton = document.querySelector('.hero-pause');
  if (!bouton) return;
  var maj = function () { bouton.hidden = reduit.matches; };
  maj();
  if (reduit.addEventListener) reduit.addEventListener('change', maj);
  bouton.addEventListener('click', function () {
    var arret = !html.classList.contains('fond-arret');
    html.classList.toggle('fond-arret', arret);
    if (video) { if (arret) video.pause(); else video.play().catch(function () {}); }
    bouton.setAttribute('aria-pressed', String(arret));
    bouton.textContent = arret ? 'Lecture' : 'Pause';
    bouton.setAttribute('aria-label', arret ? 'Relancer le mouvement' : 'Mettre en pause le mouvement');
  });
})();
