/* Vidéo de l'accueil : « Brazilian Jiu Jitsu Highlights » (Jakub Ceg), version intégrale avec sa bande-son.
 * - Une seule vidéo, fixée en fond de toute la page d'accueil : elle démarre au premier écran et continue de tourner
 *   derrière les sections jusqu'au pied de page, sans jamais être recréée ni relancée (ancres comprises).
 * - Son : tenté seulement pour une visite qui démarre en haut de l'accueil. Refus du navigateur → lecture muette et
 *   bouton « Activer le son ». Premier défilement significatif ou lien vers une ancre basse → son coupé, la vidéo
 *   continue en muet. Le son ne revient jamais seul : de retour en haut, le visiteur peut le réactiver.
 * - Pause explicite respectée partout. Onglet masqué → suspension, reprise après nouvelle vérification de l'état.
 * - Lien vers une autre page → lecture et son coupés tout de suite ; en quittant la page, la vidéo est déchargée.
 *   Retour navigateur (cache de page) → reprise muette.
 * - Mouvement réduit ou économie de données : affiche seule, aucun téléchargement, lecture sur action.
 * - Échec de la vidéo : l'affiche et le contenu restent, les commandes disparaissent. Sans JavaScript : affiche seule.
 * - Entrée du titre (CSS) : elle prend fin immédiatement à la première interaction ou à l'ouverture d'une ancre.
 * - Flèches du rail « La saison » (souris) : défilement d'environ un écran de photos.
 */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  var economie = Boolean(navigator.connection && navigator.connection.saveData);

  // Flèches du rail « La saison »
  var rail = document.querySelector('.saison-rail');
  document.querySelectorAll('.rail-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      if (rail) rail.scrollBy({ left: Number(b.dataset.rail) * rail.clientWidth * 0.8, behavior: reduit.matches ? 'auto' : 'smooth' });
    });
  });

  var hero = document.getElementById('accueil');
  var video = document.querySelector('.hero-video');
  var commandes = document.querySelector('.hero-commandes');
  var btnLecture = commandes && commandes.querySelector('.hero-lecture');
  var btnSon = commandes && commandes.querySelector('.hero-son');

  // Entrée du titre et de la navigation : terminée dès que le visiteur agit (ou arrive ailleurs qu'en haut)
  var finirEntree = function () {
    if (html.classList.contains('entree-finie')) return;
    html.classList.add('entree-finie');
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.removeEventListener(t, finirEntree, true); });
  };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.addEventListener(t, finirEntree, { capture: true, passive: true }); });
  window.addEventListener('hashchange', finirEntree);

  if (!hero || !video || !btnLecture || !btnSon) { finirEntree(); return; }

  // « En haut » : le héros occupe encore la moitié haute de l'écran
  var enHaut = function () {
    var r = hero.getBoundingClientRect();
    return r.bottom > window.innerHeight * 0.5;
  };

  var etat = {
    voulu: !reduit.matches && !economie, // la vidéo doit-elle tourner ?
    haut: enHaut(),
    depuisLeHaut: false,                 // visite commencée en haut : seule à tenter le son automatiquement
    sonTente: false,
    sonCoupeParChoix: false,
    sortie: false,                       // lien vers une autre page : plus rien ne joue
    echec: false,
  };
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var retourNavigateur = Boolean(nav && nav.type === 'back_forward');
  // Retour navigateur : la position restaurée peut être basse, la visite reste muette
  etat.depuisLeHaut = etat.haut && !retourNavigateur && !location.hash.replace(/^#(accueil|contenu)?$/, '');
  // Pas de lecture automatique (visite hors du haut, mouvement réduit, économie de données) : aucune projection
  if (!etat.depuisLeHaut || !etat.voulu) finirEntree();

  html.classList.add('hero-js');
  commandes.hidden = false;

  var majCommandes = function () {
    var joue = !video.paused && !video.ended;
    btnLecture.textContent = joue ? 'Pause' : 'Lecture';
    btnLecture.setAttribute('aria-label', joue ? 'Mettre la vidéo en pause' : 'Lire la vidéo');
    btnSon.textContent = video.muted ? 'Activer le son' : 'Couper le son';
    btnSon.setAttribute('aria-label', video.muted ? 'Activer le son de la vidéo' : 'Couper le son de la vidéo');
    btnSon.hidden = !etat.haut; // le son ne se règle qu'en haut de l'accueil
    html.classList.toggle('hero-joue', joue);
    html.classList.toggle('apres-hero', !etat.haut);
  };

  var reprise = 0; // position retrouvée après un retour arrière (la vidéo est déchargée en quittant la page)
  var charger = function () {
    if (video.getAttribute('src')) return;
    video.preload = 'auto';
    video.src = video.dataset.src;
    if (reprise) { try { video.currentTime = reprise; } catch (e) { /* position ignorée */ } }
  };

  var peutJouer = function () {
    return etat.voulu && !etat.sortie && !etat.echec && document.visibilityState === 'visible';
  };

  // Lecture muette : jamais refusée par les navigateurs, sauf blocage total (économie d'énergie…)
  var lireMuet = function () {
    video.muted = true;
    var p = video.play();
    if (p && p.catch) p.catch(function (e) { if (!e || e.name !== 'AbortError') { etat.voulu = false; finirEntree(); majCommandes(); } });
  };

  var lire = function () {
    charger();
    // Première lecture d'une visite commencée en haut : on demande le son, le navigateur décide
    if (!etat.sonTente && etat.depuisLeHaut && etat.haut && !etat.sonCoupeParChoix) {
      etat.sonTente = true;
      video.muted = false;
      var essai = video.play();
      if (essai && essai.catch) {
        essai.catch(function (e) {
          if (e && e.name === 'AbortError') return; // pause demandée entre-temps
          if (peutJouer()) lireMuet(); else { video.muted = true; majCommandes(); }
        });
      }
      return;
    }
    etat.sonTente = true;
    if (!video.muted && !etat.haut) video.muted = true; // en fond : toujours muet
    var p = video.play();
    if (p && p.catch) {
      p.catch(function (e) {
        if (e && e.name === 'AbortError') return;
        if (!video.muted && peutJouer()) lireMuet(); else { etat.voulu = false; finirEntree(); majCommandes(); }
      });
    }
  };

  // La vidéo n'est demandée qu'après l'événement load : elle ne retarde ni la page ni l'affiche (LCP)
  var pret = document.readyState === 'complete';
  var appliquer = function () {
    if (peutJouer() && pret) { if (video.paused) lire(); }
    else if (!video.paused) video.pause();
    majCommandes();
  };
  if (!pret) window.addEventListener('load', function () {
    pret = true;
    etat.haut = enHaut();
    if (!etat.haut) { etat.depuisLeHaut = false; couperSon(); finirEntree(); }
    appliquer();
  }, { once: true });

  var couperSon = function () { if (!video.muted) video.muted = true; };

  // Sortie du haut de l'accueil : le son se coupe, la vidéo continue en fond
  var surPosition = function () {
    var haut = enHaut();
    if (haut === etat.haut) return;
    etat.haut = haut;
    if (!haut) { couperSon(); finirEntree(); }
    majCommandes();
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(surPosition, { rootMargin: '0px 0px -50% 0px', threshold: 0 }).observe(hero);
  }
  window.addEventListener('scroll', surPosition, { passive: true });

  // Liens : ancre basse → son coupé avant le défilement ; autre page → lecture et son coupés tout de suite
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var url = new URL(a.href, location.href);
    var memePage = url.origin === location.origin && url.pathname === location.pathname && url.search === location.search;
    if (memePage) {
      finirEntree();
      if (url.hash && url.hash !== '#accueil' && url.hash !== '#contenu') { couperSon(); majCommandes(); }
      return;
    }
    if (a.target === '_blank' || e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) { couperSon(); majCommandes(); return; }
    etat.sortie = true;
    couperSon();
    if (!video.paused) video.pause();
    majCommandes();
    // Navigation annulée (page restée affichée) : on rétablit la lecture de fond, muette
    setTimeout(function () { if (document.visibilityState === 'visible') { etat.sortie = false; appliquer(); } }, 4000);
  }, true);
  window.addEventListener('hashchange', function () { if (!enHaut()) couperSon(); surPosition(); });

  // Onglet masqué : suspension ; au retour, l'état est vérifié avant toute reprise (jamais de son ajouté)
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') { if (!video.paused) video.pause(); majCommandes(); return; }
    etat.haut = enHaut();
    if (!etat.haut) couperSon();
    appliquer();
  });

  // En quittant la page : arrêt et déchargement (aucun téléchargement ni son ne reste en arrière-plan)
  window.addEventListener('pagehide', function () {
    couperSon();
    if (!video.paused) video.pause();
    if (!video.getAttribute('src')) return;
    reprise = video.currentTime || 0;
    video.removeAttribute('src');
    video.load();
  });
  // Retour navigateur (cache de page) : reprise muette, quelle que soit la position
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    etat.sortie = false;
    etat.sonTente = true;
    video.muted = true;
    etat.haut = enHaut();
    finirEntree();
    appliquer();
  });

  if (reduit.addEventListener) reduit.addEventListener('change', function () {
    if (!reduit.matches) return;
    etat.voulu = false;
    if (!video.paused) video.pause();
    majCommandes();
  });

  video.addEventListener('error', function () {
    etat.echec = true;
    etat.voulu = false;
    finirEntree(); // vidéo indisponible : titre et navigation tout de suite, sur l'affiche
    html.classList.add('hero-echec');
    commandes.hidden = true;
    try { video.pause(); } catch (e) { /* rien */ }
  });
  ['play', 'playing', 'pause', 'volumechange'].forEach(function (t) { video.addEventListener(t, majCommandes); });

  btnLecture.addEventListener('click', function () {
    finirEntree();
    if (!video.paused) {
      etat.voulu = false;
      video.pause();
    } else {
      etat.voulu = true;
      etat.sortie = false;
      charger();
      // Geste du visiteur : en haut, le son suit son dernier choix ; en fond, muet
      if (etat.haut && etat.depuisLeHaut && !etat.sonCoupeParChoix && !etat.sonTente) video.muted = false;
      etat.sonTente = true;
      if (!etat.haut) video.muted = true;
      var p = video.play();
      if (p && p.catch) p.catch(function (e) { if (!e || e.name !== 'AbortError') lireMuet(); });
    }
    majCommandes();
  });
  btnSon.addEventListener('click', function () {
    finirEntree();
    etat.sonTente = true;
    if (video.muted) {
      etat.sonCoupeParChoix = false;
      video.muted = false;
      if (video.paused && !etat.echec) { etat.voulu = true; etat.sortie = false; charger(); var p = video.play(); if (p && p.catch) p.catch(function () { /* l'état reste visible sur le bouton */ }); }
    } else {
      etat.sonCoupeParChoix = true;
      video.muted = true;
    }
    majCommandes();
  });

  majCommandes();
})();
