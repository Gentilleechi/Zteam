/* Héros vidéo de l'accueil : « Brazilian Jiu Jitsu Highlights » (Jakub Ceg), version intégrale avec sa musique.
 * - La vidéo ne joue que lorsque le héros occupe l'écran. Dès qu'on en sort (défilement, lien vers une ancre ou une
 *   autre page, menu ouvert, onglet masqué), elle s'arrête, son compris ; le tatami reste le fond des sections.
 *   Au retour dans le héros, elle reprend, sauf si la personne l'a mise en pause elle-même.
 * - Lecture automatique : avec le son si le navigateur l'autorise, sinon muette avec un bouton « Activer le son ».
 *   Aucune tentative de contourner la politique du navigateur : on essaie une fois, puis on se range à son choix.
 * - Mouvement réduit ou données économisées : rien n'est chargé, l'affiche reste, la lecture se fait sur action.
 * - Échec de la vidéo : l'affiche reste, les commandes disparaissent. Sans JavaScript : affiche seule, aucun
 *   téléchargement. Le menu et les liens ne dépendent jamais de ce script.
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
  var video = hero && hero.querySelector('.hero-video');
  var commandes = hero && hero.querySelector('.hero-commandes');
  var btnLecture = commandes && commandes.querySelector('.hero-lecture');
  var btnSon = commandes && commandes.querySelector('.hero-son');
  if (!video || !btnLecture || !btnSon) return;

  var etat = {
    voulu: !reduit.matches && !economie, // la vidéo doit-elle jouer quand le héros est à l'écran ?
    dansHero: false,                     // connu après la première mesure : rien ne démarre avant
    mesure: false,
    menu: false,
    navigation: false,                   // clic sur une ancre : arrêt jusqu'à la fin du défilement
    echec: false,
    sonDecide: false,                    // politique du navigateur déjà consultée (première lecture)
    sonCoupeParChoix: false,
  };
  html.classList.add('hero-js');
  commandes.hidden = false;

  var majCommandes = function () {
    var joue = !video.paused && !video.ended;
    btnLecture.textContent = joue ? 'Pause' : 'Lecture';
    btnLecture.setAttribute('aria-label', joue ? 'Mettre la vidéo en pause' : 'Lire la vidéo');
    btnSon.textContent = video.muted ? 'Activer le son' : 'Couper le son';
    btnSon.setAttribute('aria-label', video.muted ? 'Activer le son de la vidéo' : 'Couper le son de la vidéo');
    html.classList.toggle('hero-joue', joue);
  };

  var reprise = 0; // position à retrouver après un retour arrière (la vidéo est déchargée en quittant la page)
  var charger = function () {
    if (video.getAttribute('src')) return;
    video.preload = 'auto';
    video.src = video.dataset.src;
    if (reprise) { try { video.currentTime = reprise; } catch (e) { /* position ignorée */ } }
  };

  var lire = function (parGeste) {
    charger();
    // Première lecture automatique : on demande le son ; refus du navigateur → lecture muette
    if (!etat.sonDecide && !parGeste) {
      etat.sonDecide = true;
      video.muted = false;
      var essai = video.play();
      if (essai && essai.catch) {
        essai.catch(function (e) {
          if (e && e.name === 'AbortError') return; // pause demandée entre-temps
          video.muted = true;
          majCommandes();
          if (!peutJouer()) return;
          var muet = video.play();
          if (muet && muet.catch) muet.catch(function () { etat.voulu = false; majCommandes(); });
        });
      }
      return;
    }
    if (parGeste) { etat.sonDecide = true; if (!etat.sonCoupeParChoix) video.muted = false; }
    var p = video.play();
    if (p && p.catch) {
      p.catch(function (e) {
        if (e && e.name === 'AbortError') return;
        if (!video.muted) { // son refusé hors geste : on retombe sur la lecture muette
          video.muted = true;
          var muet = video.play();
          if (muet && muet.catch) muet.catch(function () { etat.voulu = false; majCommandes(); });
        } else { etat.voulu = false; }
        majCommandes();
      });
    }
  };

  var peutJouer = function () {
    return etat.voulu && etat.dansHero && !etat.menu && !etat.navigation && !etat.echec && document.visibilityState === 'visible';
  };

  // La vidéo n'est demandée qu'après l'événement load : elle ne retarde ni la page ni l'affiche (LCP)
  var pret = document.readyState === 'complete';
  if (!pret) window.addEventListener('load', function () { pret = true; appliquer(); }, { once: true });

  var appliquer = function () {
    if (peutJouer() && pret) { if (video.paused) lire(false); }
    else if (!video.paused) video.pause();
    majCommandes();
  };

  // Arrêt immédiat (son compris) : la vidéo reprendra au retour dans le héros si rien d'autre ne l'interdit
  var arreter = function () { if (!video.paused) video.pause(); majCommandes(); };

  // Le héros est « à l'écran » tant que son bas dépasse la moitié de la fenêtre
  var mesurer = function () {
    var r = hero.getBoundingClientRect();
    return r.bottom > window.innerHeight * 0.5 && r.top < window.innerHeight * 0.5;
  };
  var surPosition = function (dedans) {
    etat.mesure = true;
    etat.dansHero = dedans;
    html.classList.toggle('apres-hero', !dedans);
    appliquer();
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entrees) {
      surPosition(entrees[entrees.length - 1].isIntersecting);
    }, { rootMargin: '-49% 0px -50% 0px', threshold: 0 }).observe(hero);
  } else {
    var surDefilement = function () { var d = mesurer(); if (d !== etat.dansHero || !etat.mesure) surPosition(d); };
    window.addEventListener('scroll', surDefilement, { passive: true });
    surDefilement();
  }

  // Lien vers une ancre ou une autre page : arrêt avant même le défilement ou le changement de page
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var url = new URL(a.href, location.href);
    var memePage = url.origin === location.origin && url.pathname === location.pathname;
    if (memePage && (!url.hash || url.hash === '#accueil' || url.hash === '#contenu')) return;
    etat.navigation = true;
    arreter();
    finNavigation(900);
  }, true);
  // Fin du défilement vers l'ancre (ou nouvel onglet) : nouvelle mesure ; reprise seulement si l'on est resté sur le héros
  var minuteur = null;
  var finNavigation = function (delai) {
    clearTimeout(minuteur);
    minuteur = setTimeout(function () {
      etat.navigation = false;
      etat.dansHero = mesurer();
      html.classList.toggle('apres-hero', !etat.dansHero);
      appliquer();
    }, delai);
  };
  window.addEventListener('scroll', function () { if (etat.navigation) finNavigation(250); }, { passive: true });
  window.addEventListener('hashchange', function () {
    if (location.hash && location.hash !== '#accueil') { etat.dansHero = mesurer(); appliquer(); }
  });

  // Menu mobile ouvert : la vidéo s'arrête ; elle reprend à sa fermeture si l'on est toujours sur le héros
  var toggle = document.querySelector('.menu-toggle');
  if (toggle && 'MutationObserver' in window) {
    new MutationObserver(function () {
      etat.menu = toggle.getAttribute('aria-expanded') === 'true';
      if (!etat.menu) etat.dansHero = mesurer();
      appliquer();
    }).observe(toggle, { attributes: true, attributeFilter: ['aria-expanded'] });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !etat.menu) etat.dansHero = mesurer();
    appliquer();
  });
  // En quittant la page : arrêt et déchargement (aucun téléchargement ni connexion ne reste ouvert en arrière-plan)
  window.addEventListener('pagehide', function () {
    arreter();
    if (!video.getAttribute('src')) return;
    reprise = video.currentTime || 0;
    video.removeAttribute('src');
    video.load();
  });
  // Retour arrière (cache de page) : nouvelle mesure, rien ne joue si la page revient hors du héros
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    etat.dansHero = mesurer();
    appliquer();
  });

  var surReduit = function () {
    if (!reduit.matches) return;
    etat.voulu = false;
    arreter();
  };
  if (reduit.addEventListener) reduit.addEventListener('change', surReduit);

  var surEchec = function () {
    etat.echec = true;
    etat.voulu = false;
    html.classList.add('hero-echec');
    commandes.hidden = true;
    try { video.pause(); } catch (e) { /* rien */ }
  };
  video.addEventListener('error', surEchec);
  ['play', 'playing', 'pause', 'volumechange'].forEach(function (t) { video.addEventListener(t, majCommandes); });

  btnLecture.addEventListener('click', function () {
    if (!video.paused) {
      etat.voulu = false;
      video.pause();
      html.classList.add('fond-arret'); // arrête aussi le lent mouvement du tatami (WCAG 2.2.2)
    } else {
      etat.voulu = true;
      html.classList.remove('fond-arret');
      etat.dansHero = true;
      lire(true);
    }
    majCommandes();
  });
  btnSon.addEventListener('click', function () {
    etat.sonDecide = true;
    if (video.muted) {
      etat.sonCoupeParChoix = false;
      video.muted = false;
      if (video.paused && peutJouer()) lire(true);
    } else {
      etat.sonCoupeParChoix = true;
      video.muted = true;
    }
    majCommandes();
  });

  majCommandes();
})();
