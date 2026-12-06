# Partage du travail — refonte multi-pages (6 déc. 2026)

Règle : **chaque fichier a un seul responsable**. Besoin de toucher un fichier de l'autre lot → l'écrire dans `DEMANDES-CODEX.md`.

## Lot Claude (branche `claude/accueil-design`)
| Fichiers | Contenu |
|---|---|
| `assets/css/tokens.css`, `assets/css/base.css` | Couleurs, typographie, en-tête, pied de page, boutons, révélations |
| `templates/page.html` + blocs `GABARIT:ENTETE` / `GABARIT:PIED` de toutes les pages | Navigation, 2 dojos, réseaux |
| `index.html`, `assets/css/accueil.css` | Accueil en 7 blocs |
| `club/index.html`, `assets/css/club.css` | Histoire, GF Team, hommage à Julio Cesar Pereira, cours, vie du dojo, galerie |
| `assets/js/*` | Menu, révélations, vidéo de fond, planning |
| `scripts/construire.sh`, `scripts/injecter-csp.mjs`, `scripts/envoyer-ovh.sh`, `scripts/synchroniser-gabarit.mjs`, `tests/securite.sh`, `.github/workflows/*` | Chaîne de construction et de mise en ligne (déjà en place : ne pas créer d'autre workflow de déploiement) |

## Lot Codex (branche `codex/pages-qualite`)
| Fichiers | Contenu |
|---|---|
| `professeurs/index.html`, `champions/index.html`, `tarifs/index.html`, `assets/css/pages-detail.css` | Pages de détail (zone `<main>` uniquement ; en-tête/pied = gabarit) |
| `scripts/optimiser-images.sh`, `assets/img/opt/` | WebP/AVIF 480/960/1600 |
| `scripts/preparer-clips.sh`, `video/DROITS.txt` (absent = mode B) | Clips noir et blanc (mode A seulement si droits) |
| `tests/run.mjs` (et fichiers ajoutés dans `tests/` sauf `securite.sh`/`chaine.sh`), `package.json` | Tests du nouveau site, `npm run check` |
| `sitemap.xml`, `robots.txt`, `seo/schema-club.json` | Référencement |
| `docs/AMELIORATION-CONTINUE.md`, `RAPPORT-CODEX.md` | Amélioration continue, rapport |

## Contrat de l'accueil (`index.html`) — à tester par Codex
Blocs dans cet ordre, chacun une `<section>` avec cet `id` :
1. `#accueil` (héros : `h1`, bouton principal vers `tarifs/`, bouton « Voir le planning » vers `#planning`, vidéo noir et blanc `.hero-video` avec `poster`, `muted`, `playsinline`, `loop`)
2. `#jjb` (le JJB, c'est quoi ?)
3. `#histoire` (résumé + lien `club/`)
4. `#planning` (planning : `#week` rempli par `assets/js/planning.js`, filtres `#plChips`)
5. `#professeurs` (cartes → `professeurs/`)
6. `#champions` (aperçu → `champions/`)
7. `#tarifs` (« à partir de… », bouton HelloAsso, lien `tarifs/`)
Puis `<footer class="site-footer">`. Aucune autre `<section>` dans l'accueil.
En-tête : `<header class="site-header">` avec `.nav` (club/, professeurs/, champions/, #planning, tarifs/).

## Faits et liens communs
- HelloAsso (URL officielle exacte, `target="_blank" rel="noopener"`) :
  `https://www.helloasso.com/associations/a-m-j-boulogne-billancourt/adhesions/z-team-boulogne-adhesion-saison-2026-2027-2`
- Tarifs 2026-2027 : tableau `TARIFS` de l'ancien `index.html` (`git show origin/main:index.html`, script « TARIFS 2026-2027 »),
  à rendre **en HTML statique** sur `tarifs/` (pas de JS nécessaire). `COTISATIONS_ANNUELLES_OUVERTES = false` → cotisations annuelles affichées « bientôt ouvertes », sans bouton de paiement.
- Toutes les pages : chemins **relatifs** (`../assets/…`), le site est servi à la racine (zteambjj.com) **et** sous `/Zteam/` (GitHub Pages).
- Aucun `onclick=` ni `javascript:` (la CSP les bloque). Scripts dans des fichiers `.js`.

## Déplacements de l'ancien accueil (13 sections → 7 blocs + pages)
| Ancienne section | Nouvelle place |
|---|---|
| accueil | `#accueil` |
| club, tatami | `#histoire` (résumé) + `club/` |
| cours, disciplines, proteam | `club/` (cours et groupes Girlz, Kidz, Z Pro Team) + aperçu dans `#planning` |
| premiere (première séance), faq | `tarifs/` (« Votre première séance », « Questions ») |
| equipe → professeurs, filles (Laurie) | `#professeurs` (aperçu) + `professeurs/` |
| equipe → champions | `#champions` (aperçu) + `champions/` |
| planning | `#planning` |
| tarifs | `#tarifs` (aperçu) + `tarifs/` |
| galerie, bandeau | `club/` (galerie) |
| contact | pied de page commun |
