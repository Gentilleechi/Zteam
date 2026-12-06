#!/usr/bin/env node
// Recopie l'en-tête et le pied de page de templates/page.html dans toutes les pages intérieures (lot Claude).
// Usage : node scripts/synchroniser-gabarit.mjs   (--verifier : échoue si une page n'est pas à jour)
import { readFileSync, writeFileSync } from 'node:fs';
const verifier = process.argv.includes('--verifier');
const gab = readFileSync('templates/page.html', 'utf8');
const bloc = (h, n) => { const m = h.match(new RegExp(`<!-- GABARIT:${n}[\\s\\S]*?<!-- /GABARIT:${n} -->`)); return m && m[0]; };
let ecart = 0;
for (const p of ['club', 'professeurs', 'champions', 'tarifs', 'planning']) {
  let html; try { html = readFileSync(`${p}/index.html`, 'utf8'); } catch { continue; }
  let neuf = html;
  for (const n of ['ENTETE', 'PIED']) { const a = bloc(html, n), b = bloc(gab, n); if (a && b) neuf = neuf.replace(a, b); else { console.error(`${p} : bloc ${n} introuvable`); ecart++; } }
  if (neuf !== html) { ecart++; if (!verifier) writeFileSync(`${p}/index.html`, neuf); console.log(`${verifier ? 'à synchroniser' : 'synchronisé'} : ${p}/index.html`); }
}
if (verifier && ecart) process.exit(1);
