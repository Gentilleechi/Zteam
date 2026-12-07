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
  const scene = document.querySelector('.ouverture-video video');
  const plaque = document.querySelector('.dojo-fond .dojo-plaque img');
  const sections = liste('section');
  const derniere = sections.at(-1), footer = document.querySelector('footer.site-footer');
  return {
    ...snapshot,
    refs,
    baseURI: document.baseURI,
    sections: sections.map(e => e.id),
    footerApres: Boolean(derniere && footer && (derniere.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING)),
    nav: liens('header.site-header .nav a[href]'),
    retour: liens('main a[href]'),
    hero: {
      h1: textes('#accueil h1'),
      liens: liste('#accueil a[href]').map(a => ({ href: a.href, nom: a.textContent.trim() })),
      // Vidéo officielle (version ordinateur + version portrait), affiche, tatami historique en fond, titre Z-TEAM vectoriel
      ouverture: Boolean(scene?.dataset.src && scene.dataset.srcMobile && scene.muted && scene.hasAttribute('playsinline') &&
        document.querySelector('.ouverture-video img')?.getAttribute('src') &&
        plaque?.getAttribute('src') && document.querySelector('#accueil h1.zt')?.textContent.trim() === 'Z-TEAM' &&
        document.querySelector('#accueil h1.zt svg')),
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
  verifier('Accueil : ouverture : vidéo officielle (2 formats), affiche, tatami historique et titre Z-TEAM vectoriel', doc.hero.ouverture);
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
    requetes.set(requestId, { url, taille: 0 });
    if (url) {
      const entetes = new Map(Object.entries(response.headers).map(([k, v]) => [k.toLowerCase(), v]));
      const taille = Number(entetes.get('content-range')?.split('/').at(-1) || entetes.get('content-length'));
      if (taille > 0) poidsVideo.set(url, Math.max(taille, poidsVideo.get(url) || 0));
    }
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
      return [...requetes.values()].filter(r => !poidsVideo.has(r.url)).reduce((acc, r) => acc + r.taille, 0) +
        [...poidsVideo.values()].reduce((acc, taille) => acc + taille, 0);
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
      // Mouvement réduit : pas de vidéo chargée, image fixe du tatami, titre visible
      const scene = document.querySelector('.ouverture-video video');
      const plaque = document.querySelector('.dojo-fond .dojo-plaque img');
      const titre = document.querySelector('#accueil h1.zt');
      const affiche = Boolean(scene && plaque && plaque.complete && plaque.naturalWidth > 0 &&
        !scene.currentSrc && document.documentElement.classList.contains('sans-video') &&
        titre && Number(getComputedStyle(titre).opacity) === 1);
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
          verifier(page + ' : moins de 5 Mo au chargement, vidéo comprise', poids > 0 && poids < 5_000_000,
            (poids / 1e6).toFixed(2) + ' Mo');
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
