#!/usr/bin/env node
// Tests automatiques du site ZTEAM (sans dépendance : Node 22 + Google Chrome).
// Usage : node tests/run.mjs [--captures] [--liens-externes]
// Code de sortie 0 = tout est OK, 1 = au moins un test bloquant a échoué.
import { spawn, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync, rmSync, mkdtempSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const args = new Set(process.argv.slice(2));
const CAPTURES = args.has('--captures');
const EXTERNES = args.has('--liens-externes');
const results = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass, detail }); console.log(`${pass ? 'OK   ' : 'ÉCHEC'} ${name}${detail ? ' — ' + detail : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- 1. Tests statiques ----------
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
ok('Document HTML complet (doctype, lang="fr", charset)', /^<!doctype html>/i.test(html.trim()) && /<html lang="fr">/.test(html) && /<meta charset="utf-8">/i.test(html));
ok('Zoom autorisé (pas de maximum-scale / user-scalable=no)', !/maximum-scale|user-scalable\s*=\s*no/i.test(html));
ok('Balises de partage og:title, og:image', /og:title/.test(html) && /og:image/.test(html));
ok('Données structurées SportsActivityLocation', /"@type":"SportsActivityLocation"/.test(html));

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
const BUILD = mkdtempSync(join(tmpdir(), 'zteam-site-'));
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
const port = 9400 + Math.floor(Math.random() * 400), prof = join(tmpdir(), 'zteam-test-' + port);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-sandbox', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
// jusqu'à 60 s : Chrome démarre lentement sur les machines de CI
let ws; for (let i = 0; i < 240 && !ws; i++) { try { const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); ws = new WebSocket(t.webSocketDebuggerUrl); } catch { await sleep(250); } }
if (!ws) { ok('Lancement de Chrome', false, 'Chrome introuvable (variable CHROME_BIN ?)'); finish(); }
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
if (CAPTURES) mkdirSync(join(ROOT, 'rapports/captures'), { recursive: true });
const shot = async name => { if (!CAPTURES) return; const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); writeFileSync(join(ROOT, 'rapports/captures', name + '.jpg'), Buffer.from(r.result.data, 'base64')); };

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
ok('Menu mobile : 9 liens vers les sections, cibles ≥ 44 px, bouton ≥ 44 px', m1.liens === 9 && m1.bad === 0 && m1.btn >= 44);
await ev(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await sleep(500);
const m2 = JSON.parse(await menuEtat());
ok('Menu mobile : Échap le ferme et rend le défilement', m2.exp === 'false' && m2.vis === 'hidden' && m2.lock !== 'hidden', JSON.stringify(m2));
await ev(`menuBtn.click()`); await sleep(500); await ev(`document.querySelector('#menu a[href="#contact"]').click()`); await sleep(2500);
ok('Menu mobile : un clic sur un lien ferme le menu et mène à la section', await ev(`menuBtn.getAttribute('aria-expanded') === 'false' && scrollY > innerHeight * 3`) === true);

// Déchirure : une seule fois, jamais rejouée au retour (2 moitiés de canvas = 1 déchirure)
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

ws.close(); chrome.kill(); try { rmSync(prof, { recursive: true, force: true }); rmSync(BUILD, { recursive: true, force: true }); } catch {}
finish();

function finish() {
  server.close();
  const fails = results.filter(r => !r.pass);
  console.log(`\n${results.length - fails.length}/${results.length} tests réussis.`);
  writeFileSync(join(ROOT, 'rapports/derniers-tests.json'), JSON.stringify({ date: new Date().toISOString(), results }, null, 2));
  process.exit(fails.length ? 1 : 0);
}
