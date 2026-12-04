#!/usr/bin/env node
// Injecte la politique de contenu (CSP) dans le HTML PUBLIÉ (pas dans index.html source :
// l'aperçu claude.ai charge le source et une CSP pourrait le casser).
// Les empreintes sha256 des scripts inline sont recalculées à chaque construction.
// Usage : node scripts/injecter-csp.mjs <fichier.html>
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const fichier = process.argv[2];
if (!fichier) { console.error('usage : injecter-csp.mjs <fichier.html>'); process.exit(2); }
let html = readFileSync(fichier, 'utf8');
const stop = msg => { console.error('CSP : ' + msg); process.exit(1); };

if (/http-equiv\s*=\s*["']?content-security-policy/i.test(html)) stop('index.html contient déjà une balise CSP (elle est injectée à la construction, ne pas la dupliquer).');

// Scripts : inline exécutables (-> empreinte) et externes (-> adresse exacte autorisée)
const inline = [], externes = [];
for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)) {
  const [, attrs, corps] = m;
  const src = attrs.match(/\ssrc\s*=\s*"([^"]+)"/i);
  const type = attrs.match(/\stype\s*=\s*"([^"]+)"/i)?.[1].toLowerCase();
  if (src) { if (/^https?:/i.test(src[1])) externes.push(src[1]); continue; }
  if (type && !/^(module|text\/javascript|application\/javascript)$/.test(type)) continue; // ex. application/ld+json : donnée, pas du code
  inline.push("'sha256-" + createHash('sha256').update(corps, 'utf8').digest('base64') + "'");
}

// Les gestionnaires onclick="..." et les adresses javascript: seraient bloqués par la CSP : on échoue plutôt que de casser le site.
let sansCode = html, avant;
do { avant = sansCode; sansCode = sansCode.replace(/<(script|style)\b[\s\S]*?<\/\1\b[^>]*>/gi, ''); } while (sansCode !== avant);
if (/<(script|style)\b/i.test(sansCode)) stop('balise <script> ou <style> non fermée ou mal formée.');
const interdit = sansCode.match(/<[^>]*\son[a-z]+\s*=|\b(?:href|src|action)\s*=\s*["']\s*javascript:/i);
if (interdit) stop('gestionnaire d’événement en ligne ou adresse javascript: trouvé : ' + interdit[0].slice(0, 80));

const scriptSrc = ["'self'", ...new Set(externes), ...inline].join(' ');
const csp = [
  "default-src 'self'",
  `script-src ${scriptSrc}`,
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  "img-src 'self' data:",
  "media-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const meta = `<meta http-equiv="Content-Security-Policy" content="${csp}">`;
// juste après <meta charset> : la politique ne s'applique qu'à ce qui suit la balise
const apres = html.replace(/(<meta charset="utf-8">)/i, `$1\n${meta}`);
if (apres === html) stop('<meta charset="utf-8"> introuvable : impossible de placer la balise.');
writeFileSync(fichier, apres);
console.log(`CSP injectée : ${inline.length} script(s) inline (sha256), ${externes.length} script(s) externe(s).`);
