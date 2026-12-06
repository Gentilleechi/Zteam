/*!
 * samurai-scroll.js — ZTEAM
 * Vidéo de fond : le samouraï apparaît, l'écran se déchire UNE SEULE FOIS comme du papier à l'instant
 * du coup de sabre, il disparaît, les jiujitsukas continuent en boucle. Aucun rejeu au défilement.
 *
 * Deux modes :
 *  A) Deux clips (recommandé) :
 *     <div class="samurai-stage" data-samurai-src="video/samurai.mp4"
 *          data-jiujitsu-src="video/jiujitsu.mp4" data-cut-time="3.0" data-poster="video/poster.webp"></div>
 *     data-cut-time  = seconde du clip samouraï où la lame frappe (la déchirure part de là ;
 *                      absent ou au-delà de la durée : la déchirure part à la fin du clip)
 *  B) Une seule vidéo (en attendant Runway) :
 *     <div class="samurai-stage" data-video-src="video/actuelle.mp4"
 *          data-cut-time="2.4" data-loop-start="3.0" data-poster="video/poster.webp"></div>
 *     data-cut-time  = seconde où la lame termine la coupe (la déchirure part de là)
 *     data-loop-start = seconde où commence la partie jiujitsu, rejouée en boucle
 *
 *  C) Samouraï seul, devant une image fixe (le vieux tatami) :
 *     <div class="samurai-stage" data-samurai-src="video/samurai.mp4" data-cut-time="3.0"></div>
 *     le fond de la page reste visible derrière ; après la coupe, seul ce fond demeure.
 *     L'événement « samurai:coupe » est émis sur document au moment du coup de sabre (tous les modes).
 *
 *  Options : data-cut="tr-bl" (haut-droite vers bas-gauche, défaut) ou "tl-br",
 *            data-*-src-mobile et data-poster-mobile pour des versions légères (largeur <= 768 px).
 */
(function () {
  'use strict';

  var stage = document.querySelector('.samurai-stage');
  if (!stage) return;

  var d = stage.dataset;
  var isMobile = window.matchMedia('(max-width: 768px)').matches;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pick = function (key) { return (isMobile && d[key + 'Mobile']) || d[key] || ''; };

  var twoClips = !!(d.samuraiSrc && d.jiujitsuSrc);
  var samuraiOnly = !!(d.samuraiSrc && !d.jiujitsuSrc);
  var cutDir = d.cut === 'tl-br' ? 'tl-br' : 'tr-bl';

  // Image d'attente (toujours présente, sert aussi de repli)
  var poster = pick('poster');
  if (poster) stage.style.backgroundImage = 'url("' + poster + '")';

  function signal() { stage.classList.add('is-cut'); document.dispatchEvent(new CustomEvent('samurai:coupe')); }

  if (reduceMotion) { stage.classList.add('is-static'); signal(); return; }

  function makeVideo(src, cls, loop) {
    var v = document.createElement('video');
    v.className = 'samurai-video ' + cls;
    v.muted = true; v.defaultMuted = true;
    v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.loop = !!loop;
    v.preload = 'auto';
    if (poster && cls !== 'is-samurai') v.poster = poster;
    v.src = src;
    stage.appendChild(v);
    return v;
  }

  var base, sam = null;
  if (twoClips) {
    base = makeVideo(pick('jiujitsuSrc'), 'is-jiujitsu', true);
    sam = makeVideo(pick('samuraiSrc'), 'is-samurai', false);
  } else if (samuraiOnly) {
    base = null;
    sam = makeVideo(pick('samuraiSrc'), 'is-samurai', false);
  } else if (d.videoSrc) {
    base = makeVideo(pick('videoSrc'), 'is-single', false);
  } else { return; }

  var cutTime = parseFloat(d.cutTime || '0');
  var loopStart = parseFloat(d.loopStart || d.cutTime || '0');
  var started = false, torn = false;

  function safePlay(v) {
    var p = v.play();
    if (p && p.catch) p.catch(function () { stage.classList.add('is-static'); if (!torn) { torn = true; signal(); } });
  }

  // ---------- Déchirure papier ----------
  function geometry(w, h) {
    // Ligne de coupe : du haut vers le bas, en diagonale
    var x0 = cutDir === 'tr-bl' ? w * 0.64 : w * 0.36;
    var x1 = cutDir === 'tr-bl' ? w * 0.36 : w * 0.64;
    var n = 30, pts = [], len = Math.hypot(x1 - x0, h);
    var nx = h / len, ny = -(x1 - x0) / len; // normale à la ligne
    for (var i = 0; i <= n; i++) {
      var t = i / n, j = (i === 0 || i === n) ? 0 : (Math.random() - 0.5) * Math.min(w, h) * 0.022;
      pts.push([x0 + (x1 - x0) * t + nx * j, h * t + ny * j]);
    }
    return { x0: x0, x1: x1, pts: pts };
  }

  function drawCover(ctx, video, w, h) {
    var vw = video.videoWidth || w, vh = video.videoHeight || h;
    var s = Math.max(w / vw, h / vh), dw = vw * s, dh = vh * s;
    ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function half(video, g, w, h, dpr, side) {
    var c = document.createElement('canvas');
    c.className = 'samurai-tear';
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    var ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    var p = g.pts;
    ctx.beginPath();
    if (side === 'a') { // côté gauche
      ctx.moveTo(0, 0); ctx.lineTo(g.x0, 0);
      for (var i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.lineTo(0, h);
    } else { // côté droit
      ctx.moveTo(g.x0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h);
      for (var k = p.length - 2; k >= 0; k--) ctx.lineTo(p[k][0], p[k][1]);
    }
    ctx.closePath();
    ctx.save(); ctx.clip();
    try { drawCover(ctx, video, w, h); } catch (e) { /* vidéo d'un autre domaine : on garde un fond */ ctx.fillStyle = '#111'; ctx.fillRect(0, 0, w, h); }
    ctx.restore();
    // Bord de papier déchiré : fibre claire + ombre
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    for (var m = 1; m < p.length; m++) ctx.lineTo(p[m][0], p[m][1]);
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(244,238,226,.95)'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(200,190,170,.8)'; ctx.lineWidth = 1; ctx.stroke();
    stage.appendChild(c);
    return c;
  }

  function slash(g, w, h) {
    var line = document.createElement('div');
    line.className = 'samurai-slash';
    var len = Math.hypot(g.x1 - g.x0, h);
    var ang = Math.atan2(h, g.x1 - g.x0) * 180 / Math.PI;
    line.style.width = len + 'px';
    line.style.left = g.x0 + 'px';
    line.style.transform = 'rotate(' + ang + 'deg) scaleX(0)';
    stage.appendChild(line);
    var a = line.animate([
      { transform: 'rotate(' + ang + 'deg) scaleX(0)', opacity: 1 },
      { transform: 'rotate(' + ang + 'deg) scaleX(1)', opacity: 1, offset: 0.6 },
      { transform: 'rotate(' + ang + 'deg) scaleX(1)', opacity: 0 }
    ], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    a.onfinish = function () { line.remove(); };
  }

  function tear(fromVideo, done) {
    var w = stage.clientWidth, h = stage.clientHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var g = geometry(w, h);
    var a = half(fromVideo, g, w, h, dpr, 'a');
    var b = half(fromVideo, g, w, h, dpr, 'b');
    if (sam) sam.classList.remove('is-visible');
    slash(g, w, h);
    var dir = cutDir === 'tr-bl' ? 1 : -1;
    var opts = { duration: 1150, delay: 120, easing: 'cubic-bezier(.55,0,.8,.3)', fill: 'forwards' };
    a.animate([{ transform: 'none', opacity: 1 },
               { transform: 'translate(' + (-26 * dir) + '%, 34%) rotate(' + (-9 * dir) + 'deg)', opacity: 0 }], opts);
    var anim = b.animate([{ transform: 'none', opacity: 1 },
               { transform: 'translate(' + (26 * dir) + '%, 22%) rotate(' + (7 * dir) + 'deg)', opacity: 0 }], opts);
    anim.onfinish = function () { a.remove(); b.remove(); if (done) done(); };
  }

  // ---------- Séquence (une seule fois par chargement de page) ----------
  function fireTear(from) {
    if (torn) return;
    torn = true;
    signal();
    tear(from, function () { if (sam) { sam.pause(); if (samuraiOnly) sam.remove(); } });
  }

  function run() {
    if (started || torn || document.hidden) return;
    started = true;
    if (twoClips || samuraiOnly) {
      if (base && base.paused) safePlay(base);
      sam.currentTime = 0;
      sam.classList.add('is-visible');
      safePlay(sam);
    } else {
      base.currentTime = 0;
      safePlay(base);
    }
  }

  if (twoClips || samuraiOnly) {
    sam.addEventListener('timeupdate', function () {
      if (cutTime > 0 && sam.currentTime >= cutTime) fireTear(sam);
    });
    sam.addEventListener('ended', function () { fireTear(sam); }); // repli : fin du clip
  } else {
    base.addEventListener('timeupdate', function () {
      if (cutTime > 0 && base.currentTime >= cutTime) fireTear(base);
    });
    base.addEventListener('ended', function () { base.currentTime = loopStart; safePlay(base); });
  }

  // Lancement unique
  var first = (twoClips || samuraiOnly) ? sam : base;
  first.addEventListener('error', function () { stage.classList.add('is-static'); if (!torn) { torn = true; signal(); } });
  if (first.readyState >= 2) run(); else first.addEventListener('loadeddata', run, { once: true });

  // Économie de batterie : pause quand l'onglet est caché ou quand le fond est recouvert
  var active = true;
  function pauseAll() { if (base) base.pause(); if (sam) sam.pause(); }
  function resumeAll() {
    if (document.hidden || !active) return;
    if (base) safePlay(base);
    if (started && !torn && sam && sam.classList.contains('is-visible')) safePlay(sam);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) pauseAll(); else resumeAll(); });

  // Appelé quand le visiteur quitte l'accueil : le samouraï doit avoir disparu (déchirure une seule fois, jamais rejouée)
  function finish() {
    if (torn) return;
    if ((twoClips || samuraiOnly) && sam.readyState >= 2 && started) { fireTear(sam); return; }
    torn = true;
    signal();
    if (sam) { sam.classList.remove('is-visible'); sam.pause(); }
    if (twoClips && !document.hidden && active) safePlay(base);
  }

  window.SamuraiScroll = {
    finish: finish,
    // appelé par la page : false quand une section opaque recouvre tout l'écran
    setActive: function (on) { active = !!on; if (active) resumeAll(); else pauseAll(); }
  };
})();
