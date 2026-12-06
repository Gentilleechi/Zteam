#!/usr/bin/env node
// Tests automatiques du site ZTEAM (sans dépendance : Node 22 + Google Chrome).
// Usage : node tests/run.mjs [--captures] [--liens-externes]
// Code de sortie 0 = tout est OK, 1 = au moins un test bloquant a échoué.
import { spawn, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync, rmSync, mkdtempSync, readdirSync, lstatSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const args = new Set(process.argv.slice(2));
const CAPTURES = args.has('--captures');
const EXTERNES = args.has('--liens-externes');
const results = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass, detail }); console.log(`${pass ? 'OK   ' : 'ÉCHEC'} ${name}${detail ? ' — ' + detail : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- 0. Fichiers temporaires : toujours supprimés (succès, échec, erreur, Ctrl-C, arrêt par un agent) ----------
const TEMP = [];      // dossiers créés par ce test dans /tmp
let chrome = null;    // Chrome lancé par ce test (groupe de processus à part, pour tout arrêter d'un coup)
const chromeVivant = () => chrome && chrome.exitCode === null && chrome.signalCode === null;
function tuerChrome(sig) { if (!chromeVivant()) return; try { process.kill(-chrome.pid, sig); } catch { try { chrome.kill(sig); } catch {} } }
function nettoyer() {
  tuerChrome('SIGKILL');
  for (const d of TEMP.splice(0)) { try { rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} }
}
process.on('exit', nettoyer);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(s === 'SIGINT' ? 130 : 143));
process.on('uncaughtException', e => { console.error('ERREUR inattendue :', e); process.exit(1); });
process.on('unhandledRejection', e => { console.error('ERREUR inattendue :', e); process.exit(1); });
// Restes d'anciens lancements (avant ce correctif, ou après un arrêt brutal du PC) : profils Chrome de test
// et constructions de test de plus de 2 h. Jamais rien d'autre.
for (const n of (() => { try { return readdirSync(tmpdir()); } catch { return []; } })()) {
  const p = join(tmpdir(), n);
  try {
    const st = lstatSync(p);
    if (!st.isDirectory() || st.uid !== process.getuid?.() || Date.now() - st.mtimeMs < 2 * 3600e3) continue;
    const profilChrome = /^(zteam-(test|cap)-|zc-|ztc|ztq)/.test(n) && existsSync(join(p, 'Local State'));
    const constructionTest = /^zteam-site-/.test(n) && existsSync(join(p, 'version.txt')) && readFileSync(join(p, 'version.txt'), 'utf8').trim() === 'test';
    if (profilChrome || constructionTest) rmSync(p, { recursive: true, force: true });
  } catch {}
}

// ---------- 1. Tests statiques ----------
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
ok('Document HTML complet (doctype, lang="fr", charset)', /^<!doctype html>/i.test(html.trim()) && /<html lang="fr">/.test(html) && /<meta charset="utf-8">/i.test(html));
ok('Zoom autorisé (pas de maximum-scale / user-scalable=no)', !/maximum-scale|user-scalable\s*=\s*no/i.test(html));
ok('Balises de partage og:title, og:image', /og:title/.test(html) && /og:image/.test(html));
ok('Données structurées SportsActivityLocation', /"@type":"SportsActivityLocation"/.test(html));


// ---- Tarifs 2026-2027 (section #tarifs, paiement HelloAsso par simples liens)
const HELLOASSO_URL = 'https://www.helloasso.com/associations/a-m-j-boulogne-billancourt/adhesions/z-team-boulogne-adhesion-saison-2026-2027-2';
ok('Tarifs : section #tarifs présente, dans le menu plein écran, le menu du header et l’index', /<section[^>]*id="tarifs"/.test(html) && /<nav class="nav"[\s\S]*?href="#tarifs"[\s\S]*?<\/nav>/.test(html) && /id="menu"[\s\S]*?<ol>[\s\S]*?href="#tarifs"[\s\S]*?<\/ol>/.test(html) && /class="index"[\s\S]*?href="#tarifs"/.test(html));
ok('Tarifs : bouton « Payer ma cotisation » dans le menu vers #tarifs', /<a class="btn ghost" href="#tarifs">Payer ma cotisation<\/a>/.test(html));
ok('Tarifs : plus de « tarifs à confirmer auprès du club »', !/à confirmer directement auprès du club/.test(html));
const helloLiens = [...html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]*helloasso[^"]*)"[^>]*>/gi)];
ok('Tarifs : tout lien HelloAsso est l’URL officielle exacte, en https, target=_blank rel="noopener"', helloLiens.length > 0 && helloLiens.every(m => m[1] === HELLOASSO_URL && /target="_blank"/.test(m[0]) && /rel="noopener"/.test(m[0])), helloLiens.map(m => m[1]).join(' '));
ok('Tarifs : aucun script ni iframe HelloAsso (CSP)', !/<(script|iframe)\b[^>]*helloasso/i.test(html));
ok('Tarifs : aucun ancien tarif 2025-26, Villebon ni Pack NoGi', !/villebon|pack\s*no-?gi/i.test(html));
ok('Tarifs : les licences ne sont pas présentées comme obligatoires', !/obligatoire/i.test(html.slice(html.indexOf('id="tarifs"'), html.indexOf('id="galerie"'))));
{ // le contenu sans JavaScript (noscript) reprend tous les prix de la donnée unique
  const data = (html.match(/const TARIFS = \[([\s\S]*?)\n  \];/) || [])[1] || '';
  const prix = [...data.matchAll(/prix: (\d+)/g)].map(m => m[1]), trois = [...data.matchAll(/troisFois: (\d+)/g)].map(m => m[1]);
  const ns = (html.match(/<noscript>\s*<div class="tarifs-nojs">([\s\S]*?)<\/noscript>/) || [])[1] || '';
  const manque = [...prix.map(p => p + ' €'), ...trois.map(p => '3 × ' + p + ' €')].filter(t => !ns.includes(t));
  ok(`Tarifs : ${prix.length} offres dans la donnée unique, toutes reprises dans le rendu sans JavaScript`, prix.length === 13 && manque.length === 0, manque.join(', '));
}

// ---- Équipe : professeurs, champions, menus
{
  const bloc = id => (html.match(new RegExp(`<div class="team-cat" id="${id}"[\\s\\S]*?</ul>`)) || [''])[0];
  const profsB = bloc('professeurs'), champB = bloc('champions');
  ok('Équipe : plus de « Professeur 1 à 5 » ni de « Championne · ZTEAM »', !/professeur\s*[1-5]\b/i.test(html) && !/Championne\s*·\s*ZTEAM/i.test(html));
  const noms = [...profsB.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]);
  ok('Équipe : #professeurs contient 6 cartes (Mehdi, Basil, Ilyes, Momen, Hadi, Laurie), toutes « de la Z-Team »', noms.join() === 'Mehdi,Basil,Ilyes,Momen,Hadi,Laurie' && (profsB.match(/Professeure? de la Z-Team<\/small>/g) || []).length === 6 && (profsB.match(/alt="[^"]*professeure? de la Z-Team/g) || []).length === 6, noms.join());
  const champN = [...champB.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]);
  ok('Équipe : #champions contient Seif et Camille seulement (pas Laurie)', champN.join() === 'Seif,Camille' && /Champion du monde/.test(champB) && /<small>Championne<\/small>/.test(champB), champN.join());
  ok('Équipe : liens #professeurs dans le menu du header, le menu plein écran et le plan du pied de page ; #champions dans le menu plein écran',
    /<nav class="nav"[\s\S]*?href="#professeurs"[\s\S]*?<\/nav>/.test(html) && /id="menu"[\s\S]*?href="#professeurs"[\s\S]*?href="#champions"/.test(html) && /<nav class="sitemap"[\s\S]*?href="#professeurs"/.test(html));
}

const refs = [...html.matchAll(/(?:src|href|data-[a-z-]*src(?:-mobile)?|data-poster(?:-mobile)?)="([^"#][^"]*)"/g)].map(m => m[1])
  .filter(u => !/^(https?:|mailto:|tel:|data:)/.test(u)).map(u => u.split('?')[0]);
const missing = [...new Set(refs)].filter(u => !existsSync(join(ROOT, u)));
ok('Fichiers locaux référencés présents', missing.length === 0, missing.join(', '));

const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]).filter(a => !ids.has(a));
ok('Ancres internes valides', anchors.length === 0, anchors.join(', '));

const cdn = [...html.matchAll(/<script[^>]+src="https?:[^"]+"[^>]*>/g)].map(m => m[0]);
ok('Scripts externes protégés par SRI (integrity + crossorigin)', cdn.every(t => /integrity="sha(256|384|512)-/.test(t) && /crossorigin/.test(t)), `${cdn.length} script(s) externe(s)`);

let poids = 0; for (const f of ['index.html', 'js/samurai-scroll.js', 'css/samurai-scroll.css', 'video/samurai.mp4', 'video/jiujitsu.mp4', 'video/poster.webp']) if (existsSync(join(ROOT, f))) poids += statSync(join(ROOT, f)).size;
ok('Poids de la page d’accueil < 5 Mo (ordinateur, hors photos)', poids < 5e6, (poids / 1e6).toFixed(2) + ' Mo');

if (EXTERNES) {
  // seulement les liens cliquables (<a href>), pas les <link rel="preconnect"> qui ne sont pas des pages
  const ext = [...new Set([...html.matchAll(/<a\s[^>]*href="(https?:[^"]+)"/g)].map(m => m[1]))];
  for (const u of ext) {
    try { const r = await fetch(u, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(10000) }); ok(`Lien externe ${u}`, r.status < 400 || r.status === 429, String(r.status)); }
    catch (e) { ok(`Lien externe ${u}`, false, e.message); }
  }
}

// ---------- 1 bis. Politique de contenu (CSP) sur la version PUBLIÉE ----------
// On construit le site exactement comme la mise en ligne (scripts/construire.sh) et on teste cette sortie.
const BUILD = mkdtempSync(join(tmpdir(), 'zteam-site-')); TEMP.push(BUILD);
let buildOk = true;
try { execSync('bash scripts/construire.sh test', { cwd: ROOT, env: { ...process.env, SORTIE: BUILD }, stdio: 'pipe' }); } catch (e) { buildOk = false; ok('Construction du site (scripts/construire.sh)', false, String(e.stderr || e.message).trim().slice(0, 300)); }
const pub = buildOk ? readFileSync(join(BUILD, 'index.html'), 'utf8') : '';
const cspMetas = [...pub.matchAll(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/gi)].map(m => m[1]);
const csp = cspMetas[0] || '';
const dir = n => (csp.split(';').map(x => x.trim()).find(x => x.startsWith(n + ' ')) || '').split(/\s+/).slice(1);
ok('CSP présente dans la page publiée (une seule balise, avant tout script)', cspMetas.length === 1 && pub.indexOf('Content-Security-Policy') < pub.search(/<script\b/i));
ok('CSP absente du index.html source (injectée seulement à la construction, aperçu claude.ai préservé)', !/Content-Security-Policy/i.test(html));
// empreintes recalculées indépendamment de l'injecteur : une empreinte par script inline exécutable
const inlines = [...pub.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)].filter(m => !/\ssrc\s*=/.test(m[1]) && !/type\s*=\s*"application\/ld\+json"/i.test(m[1]));
const absentes = inlines.map(m => `'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`).filter(h => !dir('script-src').includes(h));
ok(`CSP : empreinte sha256 de chacun des ${inlines.length} scripts inline`, inlines.length > 0 && absentes.length === 0, absentes.length ? 'manquantes : ' + absentes.join(' ') : '');
ok("CSP : script-src sans 'unsafe-inline', 'unsafe-eval', joker ni schéma nu", dir('script-src').length > 0 && !dir('script-src').some(v => /^'unsafe-(inline|eval)'$|^\*$|^https?:$|^data:$|^blob:$/.test(v)), dir('script-src').join(' ').slice(0, 120));
ok("CSP : pas de unsafe-eval ; default-src, object-src, base-uri verrouillés", !/unsafe-eval/.test(csp) && dir('default-src').join() === "'self'" && dir('object-src').join() === "'none'" && dir('base-uri').join() === "'self'");
const extScripts = [...pub.matchAll(/<script\b[^>]*\ssrc="(https?:[^"]+)"/gi)].map(m => m[1]);
ok('CSP : chaque script externe est autorisé par son adresse exacte', extScripts.every(u => dir('script-src').includes(u)), extScripts.join(', '));
ok('Construction : version.txt et .nojekyll présents', buildOk && existsSync(join(BUILD, 'version.txt')) && existsSync(join(BUILD, '.nojekyll')));

// ---------- 2. Serveur local ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.mp4': 'video/mp4', '.webm': 'video/webm', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = join(BUILD, p); if (!f.startsWith(BUILD) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  const data = readFileSync(f), type = TYPES[extname(f)] || 'application/octet-stream', range = req.headers.range;
  if (range) { const [sa, sb] = range.replace('bytes=', '').split('-'); const a = Number(sa) || 0; const end = sb ? Math.min(Number(sb), data.length - 1) : data.length - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${end}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - a + 1 }); return res.end(data.subarray(a, end + 1)); }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Accept-Ranges': 'bytes' }); res.end(data);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// ---------- 3. Tests dans Chrome ----------
const CHROME = process.env.CHROME_BIN || ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].find(b => { try { execSync(`command -v ${b}`, { stdio: 'ignore' }); return true; } catch { return false; } });
const port = 9400 + Math.floor(Math.random() * 400), prof = mkdtempSync(join(tmpdir(), `zteam-test-${port}-`)); TEMP.push(prof);
chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-sandbox', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore', detached: true });
// jusqu'à 60 s : Chrome démarre lentement sur les machines de CI
let ws; for (let i = 0; i < 240 && !ws; i++) { try { const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); ws = new WebSocket(t.webSocketDebuggerUrl); } catch { await sleep(250); } }
if (!ws) { ok('Lancement de Chrome', false, 'Chrome introuvable (variable CHROME_BIN ?)'); await finish(); }
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); let errors = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text + ' ' + (m.params.entry.url || '')); };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async x => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result.result?.value;
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
// écoute des violations CSP dès le début de chaque page (événement securitypolicyviolation)
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || 'inline')));` });
const CAP_DIR = process.env.CAPTURES_DIR || join(ROOT, 'rapports/captures');
if (CAPTURES) mkdirSync(CAP_DIR, { recursive: true });
const shot = async name => { if (!CAPTURES) return; const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); writeFileSync(join(CAP_DIR, name + '.jpg'), Buffer.from(r.result.data, 'base64')); };

// Témoin : la CSP bloque bien un script inline non déclaré et le détecteur le voit (sinon « zéro violation » ne prouverait rien)
await send('Page.navigate', { url: BASE }); await sleep(1500);
const temoin = await ev(`new Promise(r => { const n0 = window.__csp.length; window.__zz = 0; const s = document.createElement('script'); s.textContent = 'window.__zz = 1'; document.head.append(s); setTimeout(() => r(JSON.stringify({ bloque: window.__zz === 0, vu: window.__csp.length > n0 })), 300); })`);
ok('Témoin : un script inline non autorisé est bloqué et signalé', temoin === '{"bloque":true,"vu":true}', temoin);

const VIEWPORTS = [[320, 568, 1], [360, 780, 1], [390, 844, 1], [414, 896, 1], [768, 1024, 1], [1024, 768, 0], [1440, 900, 0]];
for (const [w, h, mob] of VIEWPORTS) {
  errors = [];
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mob });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await send('Page.navigate', { url: BASE }); await sleep(1500);
  // vidéos : on attend qu'elles soient prêtes (jusqu'à 15 s, le premier chargement est lent sur CI)
  await ev(`new Promise(r => { const t0 = performance.now(); (function k(){ const v = [...document.querySelectorAll('.samurai-video')]; if (v.length === 2 && v.every(x => x.readyState >= 2)) r(true); else if (performance.now() - t0 > 15000) r(false); else setTimeout(k, 200); })(); })`);
  const st = JSON.parse(await ev(`JSON.stringify({
    vids: [...document.querySelectorAll('.samurai-video')].map(v => ({ src: v.currentSrc.split('/').pop(), ready: v.readyState })),
    overflow: document.documentElement.scrollWidth - innerWidth,
    small: [...document.querySelectorAll('a.btn, button, .chip')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 40 || r.width < 40); }).map(e => (e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height)) })`));
  const wantMobile = w <= 768;
  ok(`[${w}px] Vidéos chargées (${st.vids.map(v => v.src).join(' + ')})`, st.vids.length === 2 && st.vids.every(v => v.ready >= 2) && st.vids.every(v => v.src.includes('-mobile') === wantMobile));
  ok(`[${w}px] Pas de défilement horizontal`, st.overflow <= 0, st.overflow > 0 ? `+${st.overflow}px` : '');
  ok(`[${w}px] Zones tactiles ≥ 40 px`, st.small.length === 0, [...new Set(st.small)].join(', '));
  await shot(`${w}-accueil`);
  const tear = await ev(`new Promise(r => { const t0 = performance.now(); (function k(){ if (document.querySelector('.samurai-tear')) r(true); else if (performance.now() - t0 > 6000) r(false); else requestAnimationFrame(k); })(); })`);
  ok(`[${w}px] Déchirure papier déclenchée`, tear === true);
  await ev(`scrollTo(0, document.getElementById('cours').offsetTop + (document.getElementById('cours').offsetHeight - innerHeight) / 2)`);
  await sleep(1200); await shot(`${w}-cours`);
  await ev(`scrollTo(0, document.getElementById('planning').offsetTop)`); await sleep(600); await shot(`${w}-planning`);
  const viol = await ev(`JSON.stringify(window.__csp || ['écouteur absent'])`);
  ok(`[${w}px] Aucune violation de la CSP (securitypolicyviolation)`, viol === '[]', viol);
  const fonc = JSON.parse(await ev(`JSON.stringify({
    csp: !!document.querySelector('meta[http-equiv="Content-Security-Policy"]'),
    lenis: typeof Lenis === 'function',
    brouillard: document.getElementById('fog').classList.contains('on'),
    grain: getComputedStyle(document.getElementById('grain')).backgroundImage.startsWith('url("data:image'),
    planning: document.querySelectorAll('#planning .chip').length > 0 && document.getElementById('plFacts').children.length > 0,
    polices: [...document.fonts].some(f => f.status === 'loaded') })`));
  ok(`[${w}px] Fonctions sous CSP : ${Object.keys(fonc).join(', ')}`, Object.values(fonc).every(Boolean), Object.entries(fonc).filter(([, v]) => !v).map(([k]) => k).join(', '));
  ok(`[${w}px] Aucune erreur JavaScript`, errors.length === 0, errors.slice(0, 3).join(' | '));
}
// Menu plein écran (téléphone) : ouverture, aria-expanded, verrouillage du défilement, focus, Échap, lien
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
await send('Page.navigate', { url: BASE }); await sleep(1500);
const menuEtat = () => ev(`JSON.stringify({ exp: menuBtn.getAttribute('aria-expanded'), vis: getComputedStyle(menu).visibility, lock: getComputedStyle(document.documentElement).overflow, foc: !!document.activeElement.closest('#menu'), liens: document.querySelectorAll('#menu ol a').length, bad: [...document.querySelectorAll('#menu a')].filter(a => a.getBoundingClientRect().height < 44).length, btn: Math.round(menuBtn.getBoundingClientRect().height) })`);
await ev(`menuBtn.click()`); await sleep(700);
const m1 = JSON.parse(await menuEtat());
ok('Menu mobile : ouvert, aria-expanded, scroll verrouillé, focus dans le menu', m1.exp === 'true' && m1.vis === 'visible' && m1.lock === 'hidden' && m1.foc, JSON.stringify(m1));
// 13 sections numérotées (01 à 13) + sous-entrées non numérotées (li.sub), identiques à l'index latéral et à la barre mobile
ok('Menu mobile : 13 sections numérotées + 2 sous-entrées (Professeurs, Champions), cibles ≥ 44 px, bouton ≥ 44 px', m1.liens === 15 && m1.bad === 0 && m1.btn >= 44,
  m1.liens === 15 ? '' : `${m1.liens} liens`);
ok('Navigation numérotée cohérente : menu, index latéral et sections data-sec (même nombre, mêmes cibles)', await ev(`(() => {
  const m = [...document.querySelectorAll('#menu ol li:not(.sub) a')].map(a => a.getAttribute('href'));
  const x = [...document.querySelectorAll('.index a')].map(a => a.getAttribute('href'));
  const s = [...document.querySelectorAll('[data-sec]')].map(e => '#' + e.id);
  return JSON.stringify(m) === JSON.stringify(x) && JSON.stringify(m) === JSON.stringify(s); })()`) === true);
await ev(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await sleep(500);
const m2 = JSON.parse(await menuEtat());
ok('Menu mobile : Échap le ferme et rend le défilement', m2.exp === 'false' && m2.vis === 'hidden' && m2.lock !== 'hidden', JSON.stringify(m2));
await ev(`menuBtn.click()`); await sleep(500); await ev(`document.querySelector('#menu a[href="#contact"]').click()`); await sleep(2500);
ok('Menu mobile : un clic sur un lien ferme le menu et mène à la section', await ev(`menuBtn.getAttribute('aria-expanded') === 'false' && scrollY > innerHeight * 3`) === true);


// Tarifs (téléphone puis ordinateur) : rendu depuis la donnée unique, liens et cibles tactiles
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Page.navigate', { url: BASE }); await sleep(1500);
const tar = JSON.parse(await ev(`JSON.stringify((() => { const H = ZTarifs.HELLOASSO, cartes = [...document.querySelectorAll('#tarifs .tarif')];
  const vente = cartes.filter(c => c.dataset.enVente === 'true'), hors = cartes.filter(c => c.dataset.enVente === 'false');
  const btns = [...document.querySelectorAll('#tarifs a.btn')];
  return { n: cartes.length, tableau: ZTarifs.TARIFS.length, vente: vente.length, hors: hors.length,
    venteOk: vente.every(c => { const a = c.querySelector('a.btn'); return a && a.href === H && a.rel === 'noopener' && a.target === '_blank'; }),
    horsOk: hors.every(c => !c.querySelector('a[href*="helloasso"]') && c.querySelector('a.btn').getAttribute('href') === '#contact'),
    horsSansLienDirect: !hors.some(c => c.innerHTML.includes('helloasso')),
    coherent: ZTarifs.TARIFS.filter(t => t.enVente).length === vente.length,
    petits: btns.filter(b => b.getBoundingClientRect().height < 44).length, nbtn: btns.length,
    overflow: document.documentElement.scrollWidth - innerWidth, avis: !!document.querySelector('#tarifs .tarifs-avis') === (hors.length > 0) }; })())`));
ok('Tarifs : 13 cartes rendues depuis le tableau TARIFS', tar.n === 13 && tar.tableau === 13, JSON.stringify(tar));
ok('Tarifs : offres enVente:true = bouton HelloAsso (URL exacte, https, noopener)', tar.vente === 7 && tar.venteOk && tar.coherent, JSON.stringify(tar));
ok('Tarifs : offres enVente:false = aucun lien HelloAsso, bouton vers #contact, mention « bientôt ouvertes »', tar.hors === 6 && tar.horsOk && tar.horsSansLienDirect && tar.avis, JSON.stringify(tar));
ok('Tarifs : boutons ≥ 44 px de haut (390 px), pas de défilement horizontal', tar.nbtn === 13 && tar.petits === 0 && tar.overflow <= 0, `${tar.petits} petits sur ${tar.nbtn}, débordement ${tar.overflow}`);
await ev(`scrollTo(0, document.getElementById('tarifs').offsetTop)`); await sleep(800); await shot('390-tarifs');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE }); await sleep(1800);
const tar2 = JSON.parse(await ev(`JSON.stringify({ btn: [...document.querySelectorAll('#tarifs a.btn')].filter(b => b.getBoundingClientRect().height < 44).length, overflow: document.documentElement.scrollWidth - innerWidth, nav: !!document.querySelector('.nav a[href="#tarifs"]') })`));
ok('Tarifs : ordinateur 1440 px, boutons ≥ 44 px, pas de débordement', tar2.btn === 0 && tar2.overflow <= 0 && tar2.nav, JSON.stringify(tar2));
await ev(`scrollTo(0, document.getElementById('tarifs').offsetTop)`); await sleep(800); await shot('1440-tarifs');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

// Cartes disciplines, rail à glisser, barre d'action mobile, accès rapide au planning filtré (téléphone)
await send('Page.navigate', { url: BASE }); await sleep(1500);
const tel = JSON.parse(await ev(`JSON.stringify((() => { const c = document.querySelectorAll('#cards .card'), r = c[0].getBoundingClientRect(), rail = document.getElementById('cards');
  return { n: c.length, ratio: +(r.width / r.height).toFixed(2), rail: rail.scrollWidth > rail.clientWidth, mbarCache: !document.getElementById('mbar').classList.contains('on') }; })())`));
ok('Téléphone : 4 cartes disciplines au format 4:5 dans un rail à glisser', tel.n === 4 && Math.abs(tel.ratio - .8) < .03 && tel.rail, JSON.stringify(tel));
await ev(`scrollTo(0, document.getElementById('planning').offsetTop + 10)`); await sleep(700);
const bar = JSON.parse(await ev(`JSON.stringify({ on: document.getElementById('mbar').classList.contains('on'), n: document.getElementById('mbarN').textContent, t: document.getElementById('mbarT').textContent, h: Math.round(document.getElementById('mbar').getBoundingClientRect().height) })`));
ok('Téléphone : barre d’action persistante masquée sur l’accueil, visible ensuite, section 10 Planning', tel.mbarCache && bar.on && bar.n === '10' && bar.t === 'Planning', JSON.stringify(bar));
await ev(`document.querySelector('.card-link[data-filtre="femmes"]').click()`); await sleep(1500);
ok('Carte « Féminines » : ouvre le planning filtré sur les créneaux femmes', await ev(`document.querySelector('#plChips [data-k="femmes"]').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('#week .ss:not(.off)').length === 1`) === true);
ok('Téléphone : galerie en rail natif (non épinglée)', await ev(`!document.getElementById('galerie').classList.contains('is-pinned') && document.getElementById('galTrack').scrollWidth > innerWidth`) === true);

// Ordinateur : méga-menu, cartes 3:4, galerie épinglée à défilement horizontal, visionneuse plein cadre
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE }); await sleep(1800);
await ev(`document.querySelector('.dd-btn').click()`); await sleep(500);
const dd = JSON.parse(await ev(`JSON.stringify({ exp: document.querySelector('.dd-btn').getAttribute('aria-expanded'), vis: getComputedStyle(document.getElementById('ddPanel')).visibility, imgs: [...document.querySelectorAll('#ddPanel img')].filter(i => i.getAttribute('src')).length })`));
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(400);
const dd2 = await ev(`document.querySelector('.dd-btn').getAttribute('aria-expanded')`);
ok('Méga-menu « Les cours » : s’ouvre au clic (4 vignettes chargées), Échap le ferme', dd.exp === 'true' && dd.vis === 'visible' && dd.imgs === 4 && dd2 === 'false', JSON.stringify(dd) + ' ' + dd2);
ok('Ordinateur : 4 cartes disciplines au format 3:4 sur une ligne', await ev(`(() => { const r = [...document.querySelectorAll('#cards .card')].map(c => c.getBoundingClientRect()); return r.length === 4 && r.every(x => Math.abs(x.width / x.height - .75) < .03 && Math.abs(x.top - r[0].top) < 1); })()`) === true);
const g0 = await ev(`(() => { const g = document.getElementById('galerie'); scrollTo(0, g.offsetTop + (g.offsetHeight - innerHeight) / 2); return g.classList.contains('is-pinned'); })()`); await sleep(900);
const gx = await ev(`new DOMMatrix(getComputedStyle(document.getElementById('galTrack')).transform).m41`);
ok('Galerie épinglée : le défilement vertical fait glisser les photos horizontalement', g0 === true && gx < -100, `translateX ${Math.round(gx)} px`);
await shot('1440-galerie');
await ev(`document.querySelector('.gal-open').click()`); await sleep(600);
const lb1 = JSON.parse(await ev(`JSON.stringify({ open: document.getElementById('lb').open, src: document.getElementById('lbImg').getAttribute('src'), n: document.getElementById('lbN').textContent })`));
await ev(`document.getElementById('lbNext').click()`); await sleep(200);
const lb2 = await ev(`document.getElementById('lbN').textContent`);
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(400);
const lb3 = await ev(`document.getElementById('lb').open || document.documentElement.classList.contains('lb-open')`);
ok('Visionneuse plein cadre : ouverture sur la photo cliquée, photo suivante, Échap ferme', lb1.open && /zteam-2\.webp$/.test(lb1.src) && lb1.n === '01 / 05' && lb2 === '02 / 05' && lb3 === false, JSON.stringify(lb1) + ' ' + lb2 + ' ' + lb3);
ok('Ordinateur : barre d’action mobile masquée', await ev(`getComputedStyle(document.getElementById('mbar')).display === 'none'`) === true);

// Déchirure : une seule fois, jamais rejouée au retour (2 moitiés de canvas = 1 déchirure)
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Page.navigate', { url: BASE }); await sleep(1200);
await ev(`window.__t = 0; new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (n.classList && n.classList.contains('samurai-tear')) window.__t++; }))).observe(document.querySelector('.samurai-stage'), { childList: true })`);
await sleep(6500); await ev(`scrollTo(0, innerHeight * 2)`); await sleep(800); await ev(`scrollTo(0, 0)`); await sleep(800); await ev(`scrollTo(0, innerHeight * 2)`); await sleep(800); await ev(`scrollTo(0, 0)`); await sleep(1500);
ok('Déchirure : une seule fois (2 moitiés), pas de rejeu en remontant puis redescendant', await ev(`window.__t`) === 2, String(await ev(`window.__t`)));
ok('Samouraï disparu après la déchirure (clip masqué)', await ev(`!document.querySelector('.samurai-video.is-samurai').classList.contains('is-visible')`) === true);

// prefers-reduced-motion : image fixe, pas de déchirure
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Page.navigate', { url: BASE }); await sleep(2500);
ok('Mouvement réduit : image fixe, aucune vidéo', await ev(`document.querySelector('.samurai-stage').classList.contains('is-static') && !document.querySelector('.samurai-video')`) === true);

ws.close();
await finish();

async function finish() {
  server.close();
  const fails = results.filter(r => !r.pass);
  console.log(`\n${results.length - fails.length}/${results.length} tests réussis.`);
  writeFileSync(join(ROOT, 'rapports/derniers-tests.json'), JSON.stringify({ date: new Date().toISOString(), results }, null, 2));
  // Chrome d'abord (fermeture propre, 3 s max), puis suppression des dossiers temporaires
  if (chromeVivant()) { const fin = new Promise(r => chrome.once('exit', r)); tuerChrome('SIGTERM'); await Promise.race([fin, sleep(3000)]); }
  nettoyer();
  process.exit(fails.length ? 1 : 0);
}
