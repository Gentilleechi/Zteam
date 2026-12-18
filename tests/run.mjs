#!/usr/bin/env node
// Node 22 + Chrome. Usage : node tests/run.mjs [--captures] [--liens-externes]
// BASE_URL=https://…/Zteam/ vise un site en ligne ; SMOKE=1 limite la suite aux contrôles rapides.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { attendre, chrome } from './chrome.mjs';
import { servir } from './serveur.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const args = new Set(process.argv.slice(2));
const SMOKE = process.env.SMOKE === '1';
const CAPTURES = !SMOKE && args.has('--captures');
const CAP_DIR = process.env.CAPTURES_DIR || join(ROOT, 'rapports/captures');
const PAGES = ['', 'club/', 'professeurs/', 'champions/', 'tarifs/'];
const VUES = [
  { width: 390, height: 844, mobile: true },
  { width: 768, height: 1024, mobile: true },
  { width: 1440, height: 900, mobile: false },
  { width: 360, height: 800, mobile: true },
];
const ACCUEIL = ['accueil', 'jjb', 'histoire', 'planning', 'professeurs', 'champions', 'tarifs'];
const HELLOASSO = 'https://www.helloasso.com/associations/a-m-j-boulogne-billancourt/adhesions/z-team-boulogne-adhesion-saison-2026-2027-2';
const resultats = [];

function verifier(nom, passe, detail = '') {
  resultats.push({ name: nom, pass: Boolean(passe), detail });
  console.log(`${passe ? 'OK   ' : 'ÉCHEC'} ${nom}${detail ? ' — ' + detail : ''}`);
}

function attributs(texte) {
  const motifs = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  return new Map([...texte.matchAll(motifs)].map(([, nom, double, simple, nu]) => [
    nom.toLowerCase(), double ?? simple ?? nu ?? '',
  ]));
}

function controlerCsp(html, page) {
  const politiques = [...html.matchAll(/<meta\b([^>]*)>/gi)]
    .map(m => ({ debut: m.index, attrs: attributs(m[1]) }))
    .filter(m => m.attrs.get('http-equiv')?.toLowerCase() === 'content-security-policy');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  const politique = politiques[0]?.attrs.get('content') || '';
  const directives = new Map(politique.split(';').map(d => {
    const [nom, ...valeurs] = d.trim().split(/\s+/);
    return [nom, valeurs];
  }));
  const scriptSrc = directives.get('script-src') || [];
  const manquants = [];
  for (const [, texte, code] of scripts) {
    const attrs = attributs(texte);
    const type = (attrs.get('type') || '').toLowerCase();
    if (type && !['module', 'text/javascript', 'application/javascript', 'importmap', 'speculationrules'].includes(type)) continue;
    const src = attrs.get('src');
    if (src) {
      if (/^(https?:)?\/\//i.test(src) && !scriptSrc.includes(src)) manquants.push(src);
      if (/^https?:\/\//i.test(src) && (!/sha(256|384|512)-/.test(attrs.get('integrity') || '') || !attrs.has('crossorigin'))) {
        manquants.push('SRI absent : ' + src);
      }
    } else {
      const empreinte = "'sha256-" + createHash('sha256').update(code).digest('base64') + "'";
      if (!scriptSrc.includes(empreinte)) manquants.push(empreinte);
    }
  }
  verifier(`CSP ${page} : une politique avant les scripts`, politiques.length === 1 &&
    (!scripts.length || politiques[0].debut < scripts[0].index));
  verifier(`CSP ${page} : directives et scripts verrouillés`,
    scriptSrc.includes("'self'") && !scriptSrc.some(v => /^(?:'unsafe-(?:inline|eval)'|\*|https?:|data:|blob:)$/.test(v)) &&
    !politique.includes("'unsafe-eval'") &&
    directives.get('default-src')?.join(' ') === "'self'" &&
    directives.get('object-src')?.join(' ') === "'none'" &&
    directives.get('base-uri')?.join(' ') === "'self'");
  verifier(`CSP ${page} : empreintes, origines exactes et SRI des scripts`, !manquants.length, manquants.join(', '));
}

function construire(sortie) {
  execFileSync('bash', ['scripts/construire.sh', 'test'], {
    cwd: ROOT, env: { ...process.env, SORTIE: sortie }, stdio: 'pipe', timeout: 60_000,
  });
  const html = readdirSync(sortie, { recursive: true }).filter(f => f.endsWith('.html')).sort();
  verifier('Construction : pages, version.txt et .nojekyll',
    [...PAGES.map(p => p + 'index.html'), 'version.txt', '.nojekyll'].every(f => existsSync(join(sortie, f))));
  for (const fichier of html) controlerCsp(readFileSync(join(sortie, fichier), 'utf8'), fichier);
  return html;
}

function route(adresse) {
  const url = new URL(adresse);
  return url.origin + url.pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '') + '/';
}

function urlBase(entree) {
  const url = new URL(entree);
  if (!['http:', 'https:'].includes(url.protocol) || url.search || url.hash) {
    throw new Error('BASE_URL doit indiquer une racine de site HTTP(S), sans requête ni fragment.');
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.toString();
}

function lirePage(details) {
  const liste = s => [...document.querySelectorAll(s)];
  const liens = s => liste(s).map(a => a.href);
  const textes = s => liste(s).map(e => e.textContent.trim());
  const ids = [...liste('[id]').map(e => e.id), ...liste('a[name]').map(a => a.name)];
  const snapshot = {
    adresse: location.href,
    langue: document.documentElement.lang,
    doctype: document.doctype?.name,
    charset: document.characterSet,
    viewport: document.querySelector('meta[name=viewport]')?.content || '',
    title: document.title.trim(),
    descriptions: liste('meta[name=description]').map(m => m.content.trim()),
    h1: textes('h1'),
    partage: ['og:title', 'og:image'].every(p => document.querySelector(`meta[property="${p}"]`)?.content.trim()),
    hello: liste('a[href]').filter(a => /(?:^|\.)helloasso\.com$/i.test(a.hostname)).map(a => ({
      url: a.getAttribute('href'), target: a.target, rel: a.rel.split(/\s+/),
    })),
    csp: Boolean(document.querySelector('meta[http-equiv="Content-Security-Policy" i]')),
    ids,
  };
  if (!details) return snapshot;

  const refs = [];
  for (const el of liste('*')) {
    for (const attr of el.attributes) {
      if (/^(?:href|src|poster|action|data-(?:.*-)?(?:src|poster)(?:-mobile)?)$/.test(attr.name) &&
          !(el.tagName === 'LINK' && ['preconnect', 'dns-prefetch'].includes(el.rel))) {
        refs.push({ valeur: attr.value, clic: el.matches('a,area') && attr.name === 'href' });
      }
      if (/^(?:data-)?(?:image)?srcset$/.test(attr.name)) {
        const candidats = attr.value.matchAll(/(?:^|,\s*)((?:data:\S+|[^\s,]+))(?:\s+[^,]+)?/g);
        for (const candidat of candidats) refs.push({ valeur: candidat[1], clic: false });
      }
    }
  }
  for (const prop of ['og:image', 'twitter:image']) {
    const image = document.querySelector(`meta[property="${prop}"],meta[name="${prop}"]`)?.content;
    if (image) refs.push({ valeur: image, clic: false });
  }
  const titres = liste('h1,h2,h3,h4,h5,h6').map(e => Number(e.tagName[1]));
  const scene = document.querySelector('.hero-media video.hero-video');
  const fondPage = getComputedStyle(document.body, '::before');
  const sections = liste('section');
  const derniere = sections.at(-1), footer = document.querySelector('footer.site-footer');
  return {
    ...snapshot,
    refs,
    baseURI: document.baseURI,
    sections: sections.map(e => e.id),
    // Pages intérieures : tatami historique en fond fixe (pseudo-élément du body), aucune vidéo dans la page
    fondTatami: fondPage.position === 'fixed' && /dojo-(1920|mobile)\.(avif|webp)/.test(fondPage.backgroundImage),
    nbVideos: document.querySelectorAll('video').length,
    footerApres: Boolean(derniere && footer && (derniere.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING)),
    nav: liens('header.site-header .nav a[href]'),
    retour: liens('main a[href]'),
    hero: {
      h1: textes('#accueil h1'),
      liens: liste('#accueil a[href]').map(a => ({ href: a.href, nom: a.textContent.trim() })),
      // Vidéo JJB (affiche, playsinline, commandes), une seule, fixée en fond de toute la page ; titre Z-TEAM en arc
      video: Boolean(scene && /\.mp4$/.test(scene.dataset.src || '') && /\.webp$/.test(scene.getAttribute('poster') || '') &&
        scene.hasAttribute('playsinline') && scene.hasAttribute('loop') &&
        document.querySelector('#accueil .hero-commandes .hero-lecture') && document.querySelector('#accueil .hero-commandes .hero-son')),
      separation: Boolean(scene && document.querySelectorAll('video').length === 1 && !document.querySelector('.ouverture-video,.dojo-fond') &&
        !/samurai|galion/.test(document.documentElement.outerHTML) &&
        getComputedStyle(document.querySelector('.hero-media')).position === 'fixed'),
      titre: Boolean(document.querySelector('#accueil h1.zt')?.textContent.trim() === 'Z-TEAM' &&
        document.querySelector('#accueil h1.zt svg textPath[href="#arcTop"]') &&
        /Anton/.test(document.querySelector('#accueil h1.zt svg text')?.getAttribute('font-family') || '')),
      logoBlanc: [...document.querySelectorAll('header.site-header .brand img')].every(i => /logo-blanc\.png$/.test(i.getAttribute('src'))),
    },
    histoire: liens('#histoire a[href]'),
    professeurs: liens('#professeurs a[href]'),
    champions: liens('#champions a[href]'),
    tarifs: liens('#tarifs a[href]'),
    planning: Boolean(document.querySelector('#planning #week')?.children.length &&
      document.querySelector('#planning #plChips')?.children.length &&
      liste('script[src]').some(script => new URL(script.src).pathname.endsWith('/assets/js/planning.js'))),
    erreursA11y: [
      ...liste('img:not([alt])').map(i => 'alt absent : ' + i.getAttribute('src')),
      ...liste('main h1,main h2,main h3').filter(t => !t.textContent.trim()).map(t => t.tagName + ' vide'),
      ...liste('a[href],button').filter(e => !e.textContent.trim() && !e.getAttribute('aria-label') &&
        !e.getAttribute('aria-labelledby') && !e.getAttribute('title') && !e.querySelector('img[alt]:not([alt=""])'))
        .map(e => 'nom absent : ' + (e.getAttribute('href') || e.outerHTML.slice(0, 100))),
      ...titres.filter((niveau, i) => i > 0 && niveau > titres[i - 1] + 1).map(n => 'saut de titre vers h' + n),
    ],
    debordement: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ecran: innerWidth,
    petitesCibles: liste('.site-footer a, .menu-toggle, .site-header .brand').map(e => [e, e.getBoundingClientRect()])
      .filter(([e, r]) => r.width && r.height && r.height < 43.5).map(([e, r]) => (e.textContent.trim().slice(0, 20) || e.className) + ' ' + Math.round(r.height) + ' px'),
  };
}

function titreEtDescription(page, doc) {
  verifier(page + ' : document en français, UTF-8 et zoom autorisé',
    doc.doctype === 'html' && doc.langue === 'fr' && doc.charset === 'UTF-8' &&
    /width\s*=\s*device-width/i.test(doc.viewport) && !/maximum-scale|user-scalable\s*=\s*no/i.test(doc.viewport));
  verifier(page + ' : titre, description, Open Graph et un h1',
    doc.title && doc.descriptions.length === 1 && doc.descriptions[0] && doc.partage && doc.h1.length === 1 && doc.h1[0]);
}

function estHello(lien) {
  return lien.url === HELLOASSO && lien.target === '_blank' && lien.rel.includes('noopener');
}

function contratAccueil(doc, base) {
  const vers = (liens, chemin) => liens.includes(new URL(chemin, base).href);
  verifier('Accueil : sept sections dans l’ordre et pied de page final',
    doc.sections.join(',') === ACCUEIL.join(',') && doc.footerApres, doc.sections.join(', '));
  verifier('Accueil : navigation principale vers les quatre pages et le planning',
    ['club/', 'professeurs/', 'champions/', '#planning', 'tarifs/'].every(p => vers(doc.nav, p)));
  verifier('Accueil : titre du héros, bouton Tarifs et bouton « Voir le planning »',
    doc.hero.h1.length === 1 && vers(doc.hero.liens.map(l => l.href), 'tarifs/') &&
    doc.hero.liens.some(l => l.href === new URL('#planning', base).href && /voir le planning/i.test(l.nom)));
  verifier('Accueil : héros vidéo JJB (affiche, playsinline, boucle, commandes lecture et son)', doc.hero.video);
  verifier('Accueil : une seule vidéo, fixée en fond de toute la page (ni tatami, ni samouraï, ni galion à l’ouverture)', doc.hero.separation);
  verifier('Accueil : titre Z-TEAM en arc (textPath #arcTop, police Anton)', doc.hero.titre);
  verifier('Accueil : logo blanc dans la barre du haut', doc.hero.logoBlanc);
  verifier('Accueil : planning rendu avec filtres par assets/js/planning.js', doc.planning);
  verifier('Accueil : liens des aperçus et bouton HelloAsso officiel',
    vers(doc.histoire, 'club/') && vers(doc.professeurs, 'professeurs/') && vers(doc.champions, 'champions/') &&
    vers(doc.tarifs, 'tarifs/') && doc.tarifs.includes(HELLOASSO) && doc.hello.every(estHello));
}

function contratTarifs(doc) {
  const noms = [
    ['Adulte résident boulonnais', 440, 147], ['Adulte', 490, 164], ['Étudiant', 400, 134],
    ['Enfants et ados', 240, 80], ['Femmes', 190], ['Pack compétition', 150],
    ['1 semaine', 30], ['1 mois', 70], ['2 mois', 120], ['1 semestre', 250],
    ['Licence CFJJB', 41], ['Licence France JJ', 46], ['Passeport CFJJB', 25],
  ];
  const normaliserNom = nom => nom.toLowerCase().replace(/^enfants? (?:et|\/) ados$/, 'enfants et ados');
  const manquants = noms.filter(([nom, prix, mensualite]) => !doc.offres.some(o =>
    normaliserNom(o.nom) === normaliserNom(nom) && new RegExp(`(?:^|\\D)${prix}\\s*€`).test(o.texte) &&
    (!mensualite || new RegExp(`3\\s*×\\s*${mensualite}\\s*€`).test(o.texte))));
  const ouvertes = doc.offres.filter(o => o.statut === 'true');
  const annuelles = doc.offres.filter(o => o.groupe === 'annuel');
  verifier('Tarifs : 13 prix et mensualités du tableau 2026–2027 dans le HTML statique', doc.offres.length === 13 && !manquants.length,
    manquants.map(m => m[0]).join(', '));
  verifier('Tarifs : chaque formule en vente mène à HelloAsso', ouvertes.length === 7 &&
    ouvertes.every(o => o.liens.includes(HELLOASSO)));
  verifier('Tarifs : cotisations annuelles bientôt ouvertes, sans lien de paiement', annuelles.length === 6 &&
    annuelles.every(o => o.statut === 'false' && !o.liens.includes(HELLOASSO)) &&
    /bientôt ouvertes/i.test(doc.annuel));
  verifier('Tarifs : première séance et questions', doc.ids.includes('premiere') && doc.ids.includes('faq'));
}

async function tarifsStatiques(navigateur, adresse) {
  const reponse = await sonder(adresse, 'GET');
  const doc = await navigateur.evaluer(html => {
    const page = new DOMParser().parseFromString(html, 'text/html');
    return {
      offres: [...page.querySelectorAll('main [data-en-vente]')].map(e => ({
        statut: e.dataset.enVente,
        groupe: e.closest('[data-groupe]')?.dataset.groupe,
        nom: e.querySelector('h2,h3,h4,h5,h6')?.textContent.trim().replace(/\s+/g, ' ') || '',
        texte: e.textContent.replace(/\s+/g, ' '),
        liens: [...e.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
      })),
      annuel: page.querySelector('main [data-groupe="annuel"]')?.textContent.replace(/\s+/g, ' ') || '',
      ids: [...page.querySelectorAll('[id]')].map(e => e.id),
    };
  }, await reponse.text());
  contratTarifs(doc);
}

async function sonder(url, methode = 'HEAD') {
  return fetch(url, { method: methode, redirect: 'follow', signal: AbortSignal.timeout(10_000) });
}

async function liensInternes(docs, base, navigateur) {
  const racine = new URL(base);
  const etats = new Map();
  const idsEnPage = new Map(docs.map(doc => [route(doc.adresse), doc.ids]));
  const externes = new Set();
  for (const doc of docs) {
    const erreurs = new Set();
    for (const ref of doc.refs) {
      if (!ref.valeur.trim() || ref.valeur.trim() === '#') continue;
      let url;
      try {
        url = new URL(ref.valeur, doc.baseURI);
      } catch {
        erreurs.add('Adresse invalide : ' + ref.valeur);
        continue;
      }
      if (!['http:', 'https:'].includes(url.protocol)) continue;
      if (url.origin !== racine.origin) {
        if (ref.clic) externes.add(url.href);
        continue;
      }
      if (ref.valeur.trim().startsWith('/') || !url.pathname.startsWith(racine.pathname)) {
        erreurs.add('Chemin interne à rendre relatif : ' + ref.valeur);
        continue;
      }
      const fragment = url.hash.slice(1);
      url.hash = '';
      if (!etats.has(url.href)) {
        try {
          let res = await sonder(url);
          if ([403, 405, 501].includes(res.status)) {
            res = await sonder(url, 'GET');
            await res.body?.cancel();
          }
          etats.set(url.href, { ok: res.ok, statut: res.status, adresse: res.url, type: res.headers.get('content-type') || '' });
        } catch (e) {
          etats.set(url.href, { ok: false, statut: e.message });
        }
      }
      const etat = etats.get(url.href);
      if (!etat.ok || !etat.adresse.startsWith(base)) {
        erreurs.add(`${ref.valeur} (${etat.ok ? 'redirection hors du site' : etat.statut})`);
        continue;
      }
      if (!fragment || fragment.startsWith(':~:text=') || !etat.type.includes('text/html')) continue;
      const cle = route(etat.adresse);
      if (!idsEnPage.has(cle)) {
        const page = await sonder(etat.adresse, 'GET');
        const ids = await navigateur.evaluer(html => {
          const doc = new DOMParser().parseFromString(html, 'text/html');
          return [...doc.querySelectorAll('[id],a[name]')].map(e => e.id || e.getAttribute('name'));
        }, await page.text());
        idsEnPage.set(cle, ids);
      }
      try {
        if (!idsEnPage.get(cle).includes(decodeURIComponent(fragment))) erreurs.add(ref.valeur + ' (ancre absente)');
      } catch {
        erreurs.add(ref.valeur + ' (ancre invalide)');
      }
    }
    verifier(new URL(doc.adresse).pathname + ' : liens, ressources et ancres internes', !erreurs.size, [...erreurs].join(' | '));
  }
  return externes;
}

async function liensExternes(liens) {
  await Promise.all([...liens].map(async url => {
    try {
      const res = await sonder(url, 'GET');
      await res.body?.cancel();
      const bot = /(?:^|\.)(instagram|helloasso)\.com$/i.test(new URL(url).hostname);
      verifier('Lien externe ' + url, res.ok || res.status === 429 || (bot && res.status === 403), String(res.status));
    } catch (e) {
      verifier('Lien externe ' + url, false, e.message);
    }
  }));
}

async function vue(navigateur, dimensions, reduite = false) {
  await navigateur.send('Emulation.setDeviceMetricsOverride', { ...dimensions, deviceScaleFactor: 1 });
  await navigateur.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: reduite ? 'reduce' : 'no-preference' }],
  });
}

async function capture(navigateur, nom) {
  const { data } = await navigateur.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  writeFileSync(join(CAP_DIR, nom + '.jpg'), Buffer.from(data, 'base64'));
}

async function indiquerMesures(navigateur, page) {
  const { lcp, cls } = await navigateur.evaluer(async () => {
    // Deux images laissent au navigateur le temps de publier les entrées de peinture.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return window.__zteamMesures;
  });
  console.log(`INFO  ${page} : mesure locale au chargement, LCP ${lcp ? (lcp / 1000).toFixed(2) + ' s' : 'indisponible'}, CLS ${cls.toFixed(3)}`);
}

function mesuresAuChargement() {
  window.__zteamMesures = { lcp: 0, cls: 0 };
  if (PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint')) {
    new PerformanceObserver(liste => {
      window.__zteamMesures.lcp = liste.getEntries().at(-1).startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  }
  if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) {
    let debut = 0, precedent = 0, cumul = 0;
    new PerformanceObserver(liste => {
      for (const entree of liste.getEntries()) {
        if (entree.hadRecentInput) continue;
        if (!cumul || entree.startTime - precedent > 1000 || entree.startTime - debut > 5000) {
          debut = entree.startTime;
          cumul = 0;
        }
        precedent = entree.startTime;
        cumul += entree.value;
        window.__zteamMesures.cls = Math.max(window.__zteamMesures.cls, cumul);
      }
    }).observe({ type: 'layout-shift', buffered: true });
  }
}

function observer(navigateur) {
  const erreurs = new Set();
  const requetes = new Map();
  const poidsVideo = new Map();

  navigateur.on('Runtime.exceptionThrown', ({ exceptionDetails: e }) => erreurs.add(e.exception?.description || e.text));
  navigateur.on('Runtime.consoleAPICalled', e => {
    if (e.type === 'error') erreurs.add(e.args.map(a => a.value ?? a.description).join(' '));
  });
  navigateur.on('Log.entryAdded', ({ entry }) => {
    if (entry.level === 'error') erreurs.add(entry.text + (entry.url ? ' ' + entry.url : ''));
  });
  navigateur.on('Network.responseReceived', ({ requestId, response, type }) => {
    if (response.status >= 400) erreurs.add(`HTTP ${response.status} ${response.url}`);
    const url = (type === 'Media' || response.mimeType?.startsWith('video/')) ? response.url : '';
    requetes.set(requestId, { url, taille: 0, recu: 0 });
    if (url) {
      const entetes = new Map(Object.entries(response.headers).map(([k, v]) => [k.toLowerCase(), v]));
      const taille = Number(entetes.get('content-range')?.split('/').at(-1) || entetes.get('content-length'));
      if (taille > 0) poidsVideo.set(url, { taille, partiel: response.status === 206 });
    }
  });
  // Octets réellement reçus : une vidéo lue en flux (requêtes partielles) ne compte que ce qui a été téléchargé
  navigateur.on('Network.dataReceived', ({ requestId, encodedDataLength }) => {
    const requete = requetes.get(requestId);
    if (requete) requete.recu = (requete.recu || 0) + encodedDataLength;
  });
  navigateur.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    const requete = requetes.get(requestId);
    if (requete) requete.taille = encodedDataLength;
  });

  return {
    erreurs,
    reset() {
      erreurs.clear();
      requetes.clear();
      poidsVideo.clear();
    },
    poids() {
      return [...requetes.values()].reduce((acc, r) => acc + Math.max(r.taille, r.recu || 0), 0);
    },
    videos() {
      return [...poidsVideo.entries()].map(([url, v]) => ({ url, ...v }));
    },
  };
}

async function mouvementReduit(navigateur, base, pages) {
  await vue(navigateur, VUES[0], true);
  for (const chemin of pages) {
    await navigateur.ouvrir(new URL(chemin, base).href);
    const etat = await navigateur.evaluer(() => {
      const revelees = [...document.querySelectorAll('.reveal,.reveal-mask')].every(e => {
        const css = getComputedStyle(e);
        return Number(css.opacity) === 1 && css.clipPath === 'none' && css.transform === 'none';
      });
      // Mouvement réduit : vidéo ni chargée ni lue (affiche seule, lecture sur action), titre et navigation visibles d'emblée
      const scene = document.querySelector('.hero-video');
      const titre = document.querySelector('#accueil h1.zt');
      const lecture = document.querySelector('#accueil .hero-lecture');
      const affiche = Boolean(scene && !scene.currentSrc && scene.paused && scene.getAttribute('poster') &&
        lecture && !lecture.closest('[hidden]') && /lire/i.test(lecture.getAttribute('aria-label') || '') &&
        titre && Number(getComputedStyle(titre).opacity) >= 0.85 &&
        Number(getComputedStyle(document.querySelector('.site-header')).opacity) === 1);
      return {
        media: matchMedia('(prefers-reduced-motion: reduce)').matches,
        mouvement: document.getAnimations().some(a => Number(a.effect?.getTiming().duration) > 100 && a.playState === 'running'),
        revelees,
        affiche,
      };
    });
    verifier('/' + chemin + ' : mouvement réduit, contenu visible' + (chemin ? '' : ' et affiche fixe'),
      etat.media && !etat.mouvement && etat.revelees && (chemin || etat.affiche), JSON.stringify(etat));
  }
}

async function navigation(navigateur, base, pages) {
  for (const chemin of pages.filter(Boolean)) {
    const destination = new URL(chemin, base).href;
    await navigateur.ouvrir(base);
    const versPage = await navigateur.evaluer(cible => {
      const lien = [...document.querySelectorAll('header.site-header .nav a[href]')].find(a => a.href === cible);
      lien?.click();
      return Boolean(lien);
    }, destination);
    const arrivee = versPage && await attendre(async () => {
      try {
        return await navigateur.evaluer(url => location.href === url && document.readyState !== 'loading', destination);
      } catch {
        return false;
      }
    }, 3_000);
    verifier('Navigation : accueil → ' + chemin, arrivee);
    if (!arrivee) await navigateur.ouvrir(destination);
    const versAccueil = await navigateur.evaluer(cible => {
      const lien = [...document.querySelectorAll('main a[href]')].find(a => a.href === cible);
      lien?.click();
      return Boolean(lien);
    }, base);
    const retour = versAccueil && await attendre(async () => {
      try {
        return await navigateur.evaluer(url => location.href === url && document.readyState !== 'loading', base);
      } catch {
        return false;
      }
    }, 3_000);
    verifier('Navigation : ' + chemin + ' → accueil', retour);
  }
}

async function clavier(navigateur, base) {
  await navigateur.ouvrir(new URL('tarifs/', base).href);
  await navigateur.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await navigateur.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  const visible = await navigateur.evaluer(() => {
    const e = document.activeElement;
    const css = getComputedStyle(e), r = e.getBoundingClientRect();
    return e.matches(':focus-visible') && r.height > 0 && r.bottom > 0 &&
      (css.outlineStyle !== 'none' || css.boxShadow !== 'none');
  });
  verifier('Clavier : le premier élément atteint avec Tab a un focus visible', visible);
}

// Vidéo de l'accueil : lecture au premier écran (son si autorisé), entrée du titre entre 5 et 6 s, son coupé au
// défilement mais vidéo muette jusqu'au pied de page (même élément, jamais relancée), ancres, pause, onglet masqué,
// sortie vers une autre page, retour arrière muet, son refusé, échec de la vidéo.
async function heroVideo(navigateur, base) {
  const etat = () => navigateur.evaluer(() => {
    const v = document.querySelector('.hero-video');
    return v ? { joue: !v.paused && v.currentTime > 0.2, pause: v.paused, muet: v.muted, src: v.currentSrc, t: v.currentTime,
      apres: document.documentElement.classList.contains('apres-hero'), y: scrollY, nb: document.querySelectorAll('video').length,
      lecture: document.querySelector('.hero-lecture')?.getAttribute('aria-label'),
      son: document.querySelector('.hero-son')?.textContent, sonVisible: !document.querySelector('.hero-son')?.hidden } : null;
  });
  const attendreEtat = (test, delai = 8_000) => attendre(async () => { const e = await etat(); return e && test(e) ? e : null; }, delai);
  // Page vierge entre deux ouvertures : l'ancienne page (et sa vidéo) est entièrement déchargée
  const ouvrir = async url => { await navigateur.ouvrir('about:blank').catch(() => {}); await navigateur.ouvrir(url); };
  const defiler = cible => navigateur.evaluer(c => {
    document.documentElement.style.scrollBehavior = 'auto';
    if (c === 0) scrollTo(0, 0); else document.querySelector(c).scrollIntoView();
  }, cible);
  // Instant (ms depuis l'ouverture de la page) atteint avant la mesure
  const jusqua = ms => attendre(() => navigateur.evaluer(m => performance.now() >= m, ms), ms + 4_000);
  const opacites = () => navigateur.evaluer(() => {
    const o = s => Number(getComputedStyle(document.querySelector(s)).opacity);
    return { t: Math.round(performance.now()), titre: o('#accueil .zt'), devise: o('.hero-motto'), bas: o('.hero-bas'), entete: o('.site-header') };
  });

  for (const dimensions of [VUES[2], VUES[0]]) {
    const ecran = dimensions.width + ' px';
    await vue(navigateur, dimensions);
    await ouvrir(base);
    const depart = await attendreEtat(e => e.joue);
    verifier(`Héros (${ecran}) : la vidéo démarre seule au premier écran, avec le son si le navigateur l’autorise`,
      depart && !depart.muet && /couper/i.test(depart.son) && depart.sonVisible, JSON.stringify(depart || await etat()));
    // Commandes son et lecture au premier plan dès la lecture, avant la projection du titre (WCAG 1.4.2)
    const commandesTot = await navigateur.evaluer(() => {
      const c = document.querySelector('.hero-commandes'), s = document.querySelector('.hero-son'), r = s.getBoundingClientRect();
      const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { t: Math.round(performance.now()), opacite: Number(getComputedStyle(c).opacity), cliquable: Boolean(dessus && s.contains(dessus)),
        titre: Number(getComputedStyle(document.querySelector('#accueil .zt')).opacity) };
    });
    verifier(`Héros (${ecran}) : commandes son et pause visibles et cliquables dès le départ, avant le titre`,
      commandesTot.t < 4_800 && commandesTot.opacite === 1 && commandesTot.cliquable && commandesTot.titre < 0.05, JSON.stringify(commandesTot));
    // Entrée : la vidéo seule jusqu'à 5 s, puis titre en projection translucide, devise, menu, texte et boutons avant 6,5 s
    await jusqua(4_600);
    const avant = await opacites();
    const cliquable = await navigateur.evaluer(() => {
      const cta = document.querySelector('#accueil .hero-cta .btn'), r = cta.getBoundingClientRect();
      const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const cmd = document.querySelector('.hero-commandes').getBoundingClientRect();
      const chevauche = [...document.querySelectorAll('#accueil .hero-cta .btn')].some(b => {
        const q = b.getBoundingClientRect();
        return !(q.right <= cmd.left || q.left >= cmd.right || q.bottom <= cmd.top || q.top >= cmd.bottom);
      });
      return Boolean(dessus && cta.contains(dessus)) && !chevauche;
    });
    await jusqua(6_800); // séquence finie à 6 s après l'initialisation du script (chargé en defer)
    const apres = await opacites();
    verifier(`Héros (${ecran}) : titre en arc absent avant 5 s, projeté translucide entre 5 et 6 s, menu et boutons ensuite, boutons cliquables`,
      avant.titre < 0.05 && avant.entete < 0.05 && apres.titre >= 0.85 && apres.titre < 1 && apres.devise === 1 && apres.bas === 1 &&
      apres.entete === 1 && cliquable, JSON.stringify({ avant, apres, cliquable }));

    // Défilement : son coupé, la même vidéo continue muette sous les sections, jusqu'au pied de page
    const t0 = (await etat()).t;
    await defiler('#planning');
    const planning = await attendreEtat(e => e.joue && e.muet && e.apres && !e.sonVisible, 2_000);
    await defiler('footer.site-footer');
    await sleep(1_200);
    const pied = await etat();
    verifier(`Héros (${ecran}) : au défilement, son coupé, la vidéo continue muette jusqu’au pied de page (un seul élément, sans redémarrage)`,
      planning && pied.joue && pied.muet && pied.nb === 1 && pied.t > t0 && pied.src === depart?.src, JSON.stringify({ planning, pied }));
    await defiler(0);
    const haut = await attendreEtat(e => !e.apres && e.sonVisible, 2_000);
    verifier(`Héros (${ecran}) : retour en haut, la vidéo tourne toujours, le son ne revient pas seul (« Activer le son » proposé)`,
      haut && haut.joue && haut.muet && /activer/i.test(haut.son), JSON.stringify(haut || await etat()));
  }

  // Réactivation volontaire en haut, puis lien vers une ancre basse : son coupé immédiatement, la vidéo continue
  await navigateur.evaluer(() => document.querySelector('.hero-son').click());
  const sonRemis = await attendreEtat(e => !e.muet && e.joue, 2_000);
  const clic = await navigateur.evaluer(() => {
    const v = document.querySelector('.hero-video');
    document.querySelector('#accueil .hero-cta a[href="#planning"]').click();
    return { muet: v.muted, joue: !v.paused };
  });
  verifier('Héros : son réactivé par le visiteur en haut, clic sur « Voir le planning » → son coupé tout de suite, vidéo maintenue',
    sonRemis && clic.muet && clic.joue, JSON.stringify({ sonRemis, clic }));

  // Pause choisie : respectée au défilement et au retour en haut
  await defiler(0);
  await navigateur.evaluer(() => document.querySelector('.hero-lecture').click());
  const enPause = await attendreEtat(e => e.pause && /lire/i.test(e.lecture), 1_000);
  await defiler('#planning'); await sleep(300); await defiler(0); await sleep(600);
  const resteEnPause = await etat();
  await navigateur.evaluer(() => document.querySelector('.hero-lecture').click());
  const relance = await attendreEtat(e => e.joue && /pause/i.test(e.lecture), 3_000);
  verifier('Héros : bouton Pause / Lecture accessible, la pause choisie est respectée au retour',
    enPause && resteEnPause.pause && relance, JSON.stringify({ enPause, resteEnPause, relance }));

  // Onglet masqué (simulé) : suspension ; au retour, reprise muette sous le héros
  await defiler('#planning');
  await attendreEtat(e => e.apres, 1_500);
  const masque = await navigateur.evaluer(async () => {
    const v = document.querySelector('.hero-video');
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    const suspendu = v.paused;
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise(r => setTimeout(r, 800));
    return { suspendu, repris: !v.paused, muet: v.muted };
  });
  verifier('Héros : onglet masqué → vidéo suspendue ; onglet revenu → reprise muette', masque.suspendu && masque.repris && masque.muet, JSON.stringify(masque));

  // Ancre profonde : la vidéo tourne en fond, muette, sans entrée de titre
  await ouvrir(base + '?arrivee=ancre#planning');
  const profonde = await attendreEtat(e => e.joue, 6_000);
  const entreeFinie = await navigateur.evaluer(() => document.documentElement.classList.contains('entree-finie'));
  verifier('Héros : arrivée directe sur #planning, vidéo muette en fond, contenus affichés d’emblée',
    profonde && profonde.muet && profonde.y > 0 && profonde.apres && entreeFinie, JSON.stringify({ profonde: profonde || await etat(), entreeFinie }));

  // Interaction pendant l'entrée : titre, menu et boutons affichés immédiatement
  await ouvrir(base);
  await navigateur.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await navigateur.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await sleep(150);
  const interrompue = await opacites();
  verifier('Héros : une interaction (Tab) met fin à l’entrée, titre et menu visibles immédiatement',
    interrompue.t < 4_500 && interrompue.titre >= 0.85 && interrompue.entete === 1 && interrompue.bas === 1, JSON.stringify(interrompue));

  // Vers une autre page : lecture et son coupés au clic ; la page intérieure ne demande aucune vidéo
  await attendreEtat(e => e.joue, 6_000);
  const sortie = await navigateur.evaluer(() => {
    const v = document.querySelector('.hero-video');
    document.querySelector('#accueil .hero-cta a[href="tarifs/"]').addEventListener('click', e => e.preventDefault(), { once: true });
    document.querySelector('#accueil .hero-cta a[href="tarifs/"]').click();
    return { pause: v.paused, muet: v.muted };
  });
  verifier('Héros : clic vers une autre page → lecture et son coupés immédiatement', sortie.pause && sortie.muet, JSON.stringify(sortie));

  // Retour arrière depuis une page intérieure vers l'accueil défilé : jamais de son
  await ouvrir(base);
  await attendreEtat(e => e.joue, 6_000);
  await defiler('#professeurs');
  await attendreEtat(e => e.muet && e.apres, 2_000);
  await navigateur.evaluer(() => { location.href = document.querySelector('header .nav a[href="club/"]').href; });
  await attendre(() => navigateur.evaluer(() => /\/club\/$/.test(location.pathname) && document.readyState === 'complete').catch(() => false), 5_000);
  const club = await navigateur.evaluer(() => ({ videos: document.querySelectorAll('video').length,
    medias: performance.getEntriesByType('resource').filter(r => /\.mp4/.test(r.name)).length }));
  await navigateur.evaluer(() => history.back());
  await attendre(() => navigateur.evaluer(() => !/\/club\/$/.test(location.pathname) && document.readyState === 'complete').catch(() => false), 5_000);
  await sleep(1_500);
  const retour = await etat();
  verifier('Héros : page Club sans vidéo ; retour arrière vers l’accueil défilé, la vidéo reste muette',
    club.videos === 0 && club.medias === 0 && retour && retour.muet && retour.y > 0, JSON.stringify({ club, retour }));

  // Le navigateur refuse le son : lecture muette et commande explicite pour l'activer (aucun contournement)
  const { identifier } = await navigateur.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    (() => { const jouer = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        return this.muted ? jouer.call(this) : Promise.reject(new DOMException('son refusé', 'NotAllowedError'));
      }; })();` });
  await ouvrir(base);
  const muet = await attendreEtat(e => e.joue && e.muet, 6_000);
  verifier('Héros : son refusé par le navigateur, lecture muette avec le bouton « Activer le son »',
    muet && /activer/i.test(muet.son), JSON.stringify(muet || await etat()));
  await navigateur.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });

  // Échec de la vidéo : affiche et contenu, commandes retirées, liens intacts
  await navigateur.send('Network.setBlockedURLs', { urls: ['*jjb-hero-*.mp4'] });
  await ouvrir(base);
  const echec = await attendre(() => navigateur.evaluer(() => document.documentElement.classList.contains('hero-echec') && {
    commandes: document.querySelector('.hero-commandes').hidden,
    affiche: Boolean(document.querySelector('.hero-video').getAttribute('poster')),
    liens: document.querySelectorAll('#accueil .hero-cta a[href]').length,
    menu: document.querySelectorAll('header .nav a[href]').length,
    t: Math.round(performance.now()),
    titre: Number(getComputedStyle(document.querySelector('#accueil .zt')).opacity),
    entete: Number(getComputedStyle(document.querySelector('.site-header')).opacity),
  }), 6_000);
  await sleep(100); // fin de la frame en cours après l'arrêt des animations
  const apresEchec = await opacites();
  verifier('Héros : vidéo indisponible, affiche et liens conservés, commandes retirées, titre et menu affichés sans attendre',
    echec && echec.commandes && echec.affiche && echec.liens === 2 && echec.menu === 5 && echec.t < 4_800 &&
    apresEchec.titre >= 0.85 && apresEchec.entete === 1, JSON.stringify({ echec, apresEchec }));
  await navigateur.send('Network.setBlockedURLs', { urls: [] });

  // Sans JavaScript : aucune séquence d'entrée, titre et navigation disponibles d'emblée, affiche seule
  await navigateur.send('Emulation.setScriptExecutionDisabled', { value: true });
  await ouvrir(base);
  const sansJs = await navigateur.evaluer(() => {
    const o = s => Number(getComputedStyle(document.querySelector(s)).opacity);
    return { jours: document.querySelectorAll('#week details[open]').length,
      seances: document.querySelectorAll('#week .ss time').length,
      titre: o('#accueil .zt'), entete: o('.site-header'), bas: o('.hero-bas'),
      affiche: Boolean(document.querySelector('.hero-video').getAttribute('poster')), src: document.querySelector('.hero-video').currentSrc };
  }).catch(e => ({ erreur: e.message }));
  await navigateur.send('Emulation.setScriptExecutionDisabled', { value: false });
  verifier('Planning : 24 créneaux sur sept jours ouverts sans JavaScript',
    sansJs.jours === 7 && sansJs.seances === 24, JSON.stringify(sansJs));
  verifier('Héros : sans JavaScript, titre, menu et boutons visibles d’emblée sur l’affiche, aucune vidéo chargée',
    sansJs.titre >= 0.85 && sansJs.entete === 1 && sansJs.bas === 1 && sansJs.affiche && !sansJs.src, JSON.stringify(sansJs));
}

async function parcours(navigateur, observateur, base, pages, complet) {
  const docs = [];
  for (const dimensions of complet ? VUES : [VUES[0]]) {
    await vue(navigateur, dimensions);
    for (const chemin of pages) {
      const cible = new URL(chemin, base).href;
      const page = `/${chemin} (${dimensions.width} px)`;
      observateur.reset();
      try {
        const res = await sonder(cible);
        verifier(page + ' : page accessible', res.ok && res.headers.get('content-type')?.includes('text/html'), String(res.status));
        if (!res.ok) continue;
        await navigateur.ouvrir(cible, !complet);
        const doc = await navigateur.evaluer(lirePage, complet);
        if (dimensions === VUES[0]) {
          titreEtDescription(page, doc);
          verifier(page + ' : CSP publiée', doc.csp);
          if (chemin === 'tarifs/') verifier('Tarifs : liens HelloAsso exacts, target=_blank rel=noopener',
            doc.hello.length > 0 && doc.hello.every(estHello), [...new Set(doc.hello.map(l => l.url))].join(' '));
          docs.push(doc);
        }
        if (!complet) continue;
        verifier(page + ' : aucun débordement horizontal', doc.debordement <= 0 && doc.ecran === dimensions.width,
          `viewport ${doc.ecran} px, dépassement ${doc.debordement} px`);
        if (dimensions.mobile) verifier(page + ' : cibles tactiles de l’en-tête et du pied de page ≥ 44 px (WCAG 2.5.8)',
          !doc.petitesCibles.length, doc.petitesCibles.join(' | '));
        if (CAPTURES) await capture(navigateur, dimensions.width + '-' + (chemin.replace(/\/$/, '') || 'accueil'));
        if (dimensions === VUES[0]) {
          verifier(page + ' : contrôle de base des textes alternatifs, noms de liens et titres',
            !doc.erreursA11y.length, doc.erreursA11y.join(' | '));
          if (!chemin) contratAccueil(doc, base);
          if (chemin === 'tarifs/') await tarifsStatiques(navigateur, cible);
        }
        if (!chemin) {
          await indiquerMesures(navigateur, page);
          const poids = observateur.poids();
          verifier(page + ' : moins de 5 Mo reçus au chargement, vidéo comprise', poids > 0 && poids < 5_000_000,
            (poids / 1e6).toFixed(2) + ' Mo');
          const videos = observateur.videos();
          verifier(page + ' : vidéo du héros demandée et servie par parties (lecture en flux)',
            videos.length === 1 && /jjb-hero-[0-9a-f]+\.mp4$/.test(videos[0].url) && videos[0].partiel,
            JSON.stringify(videos.map(v => ({ ...v, url: v.url.split('/').pop() }))));
        } else if (chemin !== 'planning/') {
          verifier(page + ' : tatami historique en fond, aucune vidéo demandée ni présente',
            doc.fondTatami && doc.nbVideos === 0 && observateur.videos().length === 0,
            JSON.stringify({ fond: doc.fondTatami, videos: doc.nbVideos, requetes: observateur.videos().length }));
        }
        const violations = await navigateur.evaluer(() => window.__zteamViolationsCsp);
        verifier(page + ' : aucune erreur console ni violation CSP', !observateur.erreurs.size && !violations.length,
          [...observateur.erreurs, ...violations].slice(0, 8).join(' | '));
      } catch (e) {
        verifier(page + ' : contrôle dans Chrome', false, e.message);
      }
    }
  }
  verifier('Pages : titres et descriptions distincts',
    docs.length === pages.length && new Set(docs.map(d => d.title.toLowerCase())).size === pages.length &&
    new Set(docs.map(d => d.descriptions[0]?.toLowerCase())).size === pages.length);

  if (complet) {
    const externes = await liensInternes(docs, base, navigateur);
    await navigation(navigateur, base, pages.filter(p => p !== 'planning/'));
    await clavier(navigateur, base);
    await heroVideo(navigateur, base);
    await mouvementReduit(navigateur, base, pages);
    if (args.has('--liens-externes')) await liensExternes(externes);
  }
}

const temporaire = mkdtempSync(join(tmpdir(), 'zteam-tests-'));
async function nettoyer() {
  for (let tentative = 0; ; tentative++) {
    try {
      rmSync(temporaire, { recursive: true, force: true });
      return;
    } catch (e) {
      // Un service Chrome peut encore enregistrer ses données après la fermeture du navigateur.
      if (!['EBUSY', 'ENOTEMPTY'].includes(e.code) || tentative === 7) throw e;
      await sleep(100 * (tentative + 1));
    }
  }
}

let serveur, navigateur;
try {
  let base, baseSecondaire;
  const pages = [...PAGES];
  if (process.env.BASE_URL) {
    base = urlBase(process.env.BASE_URL);
    if (!SMOKE) {
      const planning = await sonder(new URL('planning/', base));
      if (planning.ok && planning.headers.get('content-type')?.includes('text/html')) pages.push('planning/');
    }
  } else {
    const sortie = join(temporaire, 'site');
    const html = construire(sortie);
    if (html.includes('planning/index.html')) pages.push('planning/');
    serveur = await servir(sortie);
    const origine = `http://127.0.0.1:${serveur.address().port}`;
    base = origine + '/Zteam/';
    baseSecondaire = origine + '/';
  }
  if (CAPTURES) mkdirSync(CAP_DIR, { recursive: true });
  navigateur = await chrome(join(temporaire, 'chrome'));
  const observateur = observer(navigateur);
  if (!SMOKE) {
    await navigateur.send('Runtime.enable');
    await navigateur.send('Log.enable');
    await navigateur.send('Network.enable');
    await navigateur.send('Network.setCacheDisabled', { cacheDisabled: true });
    await navigateur.send('Page.addScriptToEvaluateOnNewDocument', { source: `
      window.__zteamViolationsCsp = [];
      document.addEventListener('securitypolicyviolation', e => {
        window.__zteamViolationsCsp.push(e.violatedDirective + ' ' + e.blockedURI);
      });
      (${mesuresAuChargement})();
    ` });
    await navigateur.ouvrir(base);
    const temoin = await navigateur.evaluer(async () => {
      window.__zteamTemoinCsp = false;
      const script = document.createElement('script');
      script.textContent = 'window.__zteamTemoinCsp = true';
      document.head.append(script);
      await new Promise(resolve => setTimeout(resolve, 100));
      return !window.__zteamTemoinCsp && window.__zteamViolationsCsp.length > 0;
    });
    verifier('Témoin CSP : un script inline non déclaré est bloqué et signalé', temoin);
  }
  await parcours(navigateur, observateur, base, pages, !SMOKE);
  if (baseSecondaire) {
    console.log('\nVérification à la racine du site');
    await parcours(navigateur, observateur, baseSecondaire, pages, false);
  }
} catch (e) {
  verifier('Exécution de la suite', false, String(e.stderr || e.stack || e.message).trim());
} finally {
  try {
    await navigateur?.fermer();
    serveur?.close();
    await nettoyer();
  } catch (e) {
    verifier('Nettoyage du serveur et du profil Chrome', false, e.message);
  }
  mkdirSync(join(ROOT, 'rapports'), { recursive: true });
  writeFileSync(join(ROOT, 'rapports/derniers-tests.json'), JSON.stringify({ date: new Date().toISOString(), results: resultats }, null, 2));
}
const passes = resultats.filter(r => r.pass).length;
console.log(`\n${passes}/${resultats.length} tests réussis.`);
process.exitCode = Number(passes !== resultats.length);
