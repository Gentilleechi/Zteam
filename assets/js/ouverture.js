/* Ouverture de l'accueil (sprint 03)
 * - La vidéo officielle (samouraï, coup de sabre en croix, déchirure, galion dans la tempête) joue une fois, muette,
 *   en plein écran, devant le tatami historique. Juste avant son fondu au noir (≈ 7 s), elle s'efface : le tatami
 *   apparaît et le titre Z-TEAM frappe (classe « ouvert »). Jamais d'écran noir : le tatami est toujours derrière.
 * - Le calque vidéo et le bouton Pause n'existent visuellement que si ce script s'exécute (classe « intro ») :
 *   sans JavaScript, ou si ce fichier ne se charge pas, la page s'ouvre directement sur le tatami et le titre.
 * - Replis : mouvement réduit (au chargement ou activé en cours de lecture), données économisées → pas de vidéo ;
 *   lecture refusée ou erreur → tatami ; vidéo bloquée → ouverture à 9 s ; défilement sous l'ouverture → immédiat.
 * - Bouton Pause : pendant la vidéo, il passe directement au tatami ; ensuite il arrête le lent mouvement du fond
 *   (critère WCAG 2.2.2).
 */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  var portrait = window.matchMedia('(max-aspect-ratio: 4/5)');
  var economie = navigator.connection && navigator.connection.saveData;
  var video = document.querySelector('.ouverture-video video');
  var FIN = 7.0; // secondes : le galion est encore net, le fondu au noir de la vidéo n'a pas commencé
  var delai = null;

  // La déchirure de la vidéo passe presque au noir (≈ 4,1–4,5 s) : on laisse alors transparaître le tatami
  var surTemps = function () {
    if (!video) return;
    var t = video.currentTime;
    html.classList.toggle('video-sombre', t >= 3.95 && t < 4.7);
    if (t >= FIN) ouvrir();
  };
  var surJoue = function () { if (video && !html.classList.contains('ouvert')) html.classList.add('video-joue'); };

  // Décharge la vidéo (immédiatement en repli, après le fondu sinon) et retire tous ses écouteurs
  var retirer = function (tout_de_suite) {
    if (delai) { clearTimeout(delai); delai = null; }
    if (!video) return;
    var v = video; video = null;
    v.removeEventListener('timeupdate', surTemps);
    v.removeEventListener('playing', surJoue);
    v.removeEventListener('ended', ouvrir);
    v.removeEventListener('error', ouvrir);
    var decharger = function () { v.pause(); v.removeAttribute('src'); v.load(); };
    if (tout_de_suite) decharger(); else setTimeout(decharger, 1200);
  };
  function ouvrir() {
    if (html.classList.contains('ouvert')) return;
    html.classList.add('ouvert');
    retirer(false);
  }
  var sansVideo = function () {
    html.classList.add('sans-video');
    retirer(true);
    html.classList.add('ouvert');
  };

  html.classList.add('intro');
  if (!video || reduit.matches || economie) {
    if (video) video.removeAttribute('autoplay');
    sansVideo();
  } else {
    video.src = video.getAttribute(portrait.matches ? 'data-src-mobile' : 'data-src');
    video.muted = true;
    video.addEventListener('playing', surJoue);
    video.addEventListener('timeupdate', surTemps);
    video.addEventListener('ended', ouvrir);
    video.addEventListener('error', ouvrir);
    var lancer = video.play();
    if (lancer && lancer.catch) lancer.catch(function () { ouvrir(); }); // lecture refusée : tatami
    delai = setTimeout(ouvrir, 9000);
  }
  // Mouvement réduit activé pendant la lecture : arrêt immédiat
  var surReduit = function () { if (reduit.matches) sansVideo(); };
  if (reduit.addEventListener) reduit.addEventListener('change', surReduit);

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
    if (video) { ouvrir(); } // pendant la vidéo : passer directement au tatami
    var arret = !html.classList.contains('fond-arret');
    html.classList.toggle('fond-arret', arret);
    bouton.setAttribute('aria-pressed', String(arret));
    bouton.textContent = arret ? 'Lecture' : 'Pause';
    bouton.setAttribute('aria-label', arret ? 'Relancer le mouvement du fond' : 'Arrêter la vidéo et le mouvement du fond');
  });
})();
