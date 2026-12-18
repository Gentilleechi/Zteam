// Extrait court et muet par défaut (téléphone : 704 px, ordinateur : 1280 px, ~3 à 4 Mo) ;
// sur grand écran, « Activer le son » charge la version intégrale avec sa musique.
(function () {
  'use strict';
  const html = document.documentElement;
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');


  // Flèches du rail « La saison »
  const rail = document.querySelector('.saison-rail');
  document.querySelectorAll('.rail-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      if (rail) rail.scrollBy({ left: Number(b.dataset.rail) * rail.clientWidth * 0.8, behavior: reduit.matches ? 'auto' : 'smooth' });
    });
  });

  const hero = document.getElementById('accueil');
  const video = document.querySelector('.hero-video');
  const commandes = document.querySelector('.hero-commandes');
  const btnLecture = commandes && commandes.querySelector('.hero-lecture');
  const btnSon = commandes && commandes.querySelector('.hero-son');

  if (!hero || !video || !btnLecture || !btnSon) return;
  const finir = () => html.classList.add('entree-finie');
  if (location.hash) finir();
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'hashchange']) {
    window.addEventListener(type, finir, { once: true, passive: true });
  }
  html.classList.add('hero-js');

  let visible = false;
  let pauseChoisie = false;
  let echec = false;
  video.muted = true;

  function libelles() {
    btnLecture.textContent = video.paused ? 'Lecture' : 'Pause';
    btnLecture.setAttribute('aria-label', btnLecture.textContent + ' de la vidéo');
    btnSon.textContent = video.muted ? 'Activer le son' : 'Couper le son';
  }
  function suspendre() {
    video.muted = true;
    video.pause();
    libelles();
  }
  function synchroniser() {
    const afficheSeule = reduit.matches || navigator.connection?.saveData || echec;
    commandes.hidden = Boolean(afficheSeule);
    if (afficheSeule || !visible || document.visibilityState !== 'visible' || pauseChoisie) {
      suspendre();
      if (afficheSeule && video.hasAttribute('src')) {
        video.removeAttribute('src');
        video.load();
      }
      return;
    }
    if (!video.hasAttribute('src')) {
      const mobile = matchMedia('(max-width: 1023px), (pointer: coarse) and (max-height: 600px)').matches;
      btnSon.hidden = mobile;
      video.src = mobile ? video.dataset.mobile : (video.dataset.ecran || video.dataset.src);
    }
    if (video.paused) video.play().catch(libelles);
  }
  video.addEventListener('play', libelles);
  video.addEventListener('pause', libelles);
  video.addEventListener('error', () => {
    echec = true;
    finir();
    html.classList.add('hero-echec');
    synchroniser();
  });
  btnLecture.addEventListener('click', () => {
    pauseChoisie = !video.paused;
    synchroniser();
  });
  btnSon.addEventListener('click', () => {
    // Premier son demandé : on passe de l'extrait muet au film intégral (seule version avec musique).
    if (video.muted && video.dataset.src && !video.currentSrc.endsWith(video.dataset.src)) {
      video.src = video.dataset.src;
      video.muted = false;
      pauseChoisie = false;
      video.play().catch(libelles);
      libelles();
      return;
    }
    video.muted = !video.muted;
    libelles();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.hash) {
      video.muted = true;
      libelles();
    } else if (link.protocol === location.protocol) suspendre();
  });
  reduit.addEventListener('change', synchroniser);
  navigator.connection?.addEventListener?.('change', synchroniser);
  document.addEventListener('visibilitychange', synchroniser);
  window.addEventListener('pagehide', suspendre);
  window.addEventListener('pageshow', synchroniser);

  // Laisser le navigateur positionner les ancres avant la première demande de média.
  window.addEventListener('load', () => {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      html.classList.toggle('apres-hero', !visible);
      synchroniser();
    }).observe(hero);
  }, { once: true });
})();
