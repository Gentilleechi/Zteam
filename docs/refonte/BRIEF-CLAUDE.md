# Brief pour Claude Code : chef de projet de la refonte ZTEAM

Tu es le **chef de projet technique** de la refonte du site du club Z TEAM (zteambjj.com).
Tu as un développeur en renfort : **Codex**, que tu pilotes en ligne de commande (`codex exec`).
Tu fais toi-même une partie du travail, tu confies l'autre à Codex, puis tu relis, fusionnes,
testes, déploies en qualification et prépares la mise en production.

Documents :
- `CAHIER-DES-CHARGES.md` : **ce qu'il faut obtenir** (architecture, textes, design, vidéo, qualité).
- `LOT-CODEX.md` : **la mission de Codex**. Tu la lui donnes telle quelle.
- Ce fichier : **l'organisation**, c'est-à-dire qui fait quoi, dans quel ordre, et comment on livre.

Commanditaire : **Hadi**. Il veut que tu sois **autonome** : pas de question pendant le travail. Fais
l'hypothèse la plus raisonnable et note-la dans `RAPPORT.md`. Seule exception : **la mise en
production**, que Hadi valide d'un clic (phase 6).

---

## 0. Garde-fous (non négociables)

1. Ne force jamais un push (`--force` interdit). Ne pousse jamais directement sur `main` :
   tout passe par une pull request.
2. Ne manipule jamais les mots de passe OVH. Ils sont dans les **secrets GitHub**, que Hadi saisit
   lui-même. Tu peux seulement vérifier qu'ils existent (`gh secret list`).
3. Avant toute mise en production, fais une **sauvegarde de la production actuelle** (phase 6).
4. N'invente aucun fait (voir le cahier des charges).
5. Si Codex est indisponible (pas installé, pas connecté, quota atteint), **fais son lot toi-même**
   et note-le dans le rapport.

---

## 1. Les environnements

Ce sont deux dossiers sur le disque et deux branches sur GitHub, mais un seul dépôt :

| Rôle | Dossier local (git worktree) | Branche GitHub |
|---|---|---|
| Base commune / intégration | dossier actuel du dépôt | `integration` |
| **Lot Claude** | `../zteam-claude` | `claude/accueil-design` |
| **Lot Codex** | `../zteam-codex` | `codex/pages-qualite` |
| Production | — | `main` (ce qui est en ligne sur zteambjj.com) |

Le travail circule ainsi :
`claude/…` et `codex/…` → (relecture + fusion) → `integration` → **qualification** → (validation de Hadi) → `main` → **production**.

- **Qualification** : copie privée du site pour tester avant la mise en ligne.
  - Si le dépôt est **public** : GitHub Pages, sur la branche `integration`.
  - S'il est **privé** : un sous-dossier `recette/` sur l'hébergement OVH, en `noindex`
    (balise meta robots et `X-Robots-Tag` dans le `.htaccess`).
- **Production** : l'hébergement OVH mutualisé de zteambjj.com, déployé par FTP depuis GitHub Actions.

---

## 2. Le partage du travail

Le principe : **chaque fichier a un seul responsable**. Les deux lots ne touchent jamais les
mêmes fichiers, ce qui permet de les fusionner sans conflit.

### Lot Claude (toi) : l'image du club et le récit

| Fichiers | Contenu |
|---|---|
| `assets/css/tokens.css`, `assets/css/base.css` | Couleurs, typographie, espacements, composants de base |
| En-tête et pied de page (le même dans toutes les pages) | Navigation, adresses des 2 sites, réseaux |
| `index.html`, `assets/css/accueil.css` | Page d'accueil en 7 blocs, avec la section héros |
| `club/index.html`, `assets/css/club.css` | Histoire du club, GF Team, hommage à Julio Cesar Pereira |
| `assets/js/animations.js`, `assets/js/video-fond.js` | Apparition des photos, mouvement, vidéo en noir et blanc |
| Tous les textes de l'accueil et de `/club` | Rédigés, puis passés dans Humanizer |

Skills à utiliser : frontend-design, Impeccable (`init`, `audit`, `polish`), les skills d'Emil
Kowalski (`/animate`, `/choreograph`, `/mobile-native`, `/review-animations`), Humanizer et Watch
(choix des passages vidéo).

### Lot Codex : les pages de détail et l'outillage qualité

| Fichiers | Contenu |
|---|---|
| `professeurs/index.html`, `champions/index.html`, `tarifs/index.html`, `assets/css/pages-detail.css` | Les 3 pages de détail, construites sur le gabarit commun |
| `scripts/optimiser-images.sh`, `assets/img/opt/` | Conversion des photos en WebP et AVIF, en plusieurs tailles |
| `scripts/preparer-clips.sh`, `video/` | Découpe des passages, noir et blanc, compression |
| `tests/`, `package.json`, `playwright.config.*` | Tests Playwright, script `npm run check` |
| `.github/workflows/` | Workflows `check.yml`, `deploy-qualif.yml` et `deploy-prod.yml` |
| `sitemap.xml`, `robots.txt`, `seo/schema-club.json` | Référencement et données structurées |
| `docs/AMELIORATION-CONTINUE.md` | Liste de contrôle avant chaque mise en ligne |

Codex ne touche **pas** aux fichiers du lot Claude. S'il a besoin d'y changer quelque chose, il
l'écrit dans `DEMANDES-CODEX.md`, et c'est toi qui fais la modification.

---

## 3. Phase 0 : préparation (toi seul, avant de lancer Codex)

1. Lis l'existant : `AGENTS.md`, `CLAUDE.md`, `BRIEF.md`, `.claude/`, puis tout le site. Repère les
   sites d'inspiration donnés par Hadi.
2. Vérifie les outils et note les résultats dans `RAPPORT.md` :
   - `git remote -v` et `gh auth status` : le dépôt GitHub et la connexion ;
   - `gh repo view --json visibility` : public ou privé (cela décide de l'environnement de qualification) ;
   - `codex --version` : la présence de Codex ;
   - la présence des skills de la section 2, avec Node, `yt-dlp` et `ffmpeg`.
3. Crée la branche `integration` à partir de `main`.
4. Pose le **socle commun**, que les deux lots utiliseront :
   - l'arborescence : `club/`, `professeurs/`, `champions/`, `tarifs/`, `assets/css`, `assets/js`,
     `assets/img/opt`, `video/`, `scripts/`, `tests/` ;
   - une première version de `tokens.css` et `base.css`, et un **gabarit de page**
     (`templates/page.html`) avec l'en-tête, le pied de page et une zone `<main>` vide ;
   - les 4 pages de détail créées à partir de ce gabarit, avec seulement leur titre ;
   - `TASKS.md`, qui recopie le tableau de partage de la section 2 ;
   - `AGENTS.md` (les règles pour Codex) et une ligne `@AGENTS.md` dans `CLAUDE.md`, pour que les deux
     agents suivent les mêmes conventions.
5. Fais un commit, puis `git push -u origin integration`.

---

## 4. Phase 1 : travail en parallèle

1. Crée les deux dossiers de travail :
   ```bash
   git worktree add ../zteam-claude -b claude/accueil-design integration
   git worktree add ../zteam-codex  -b codex/pages-qualite  integration
   cp CAHIER-DES-CHARGES.md LOT-CODEX.md ../zteam-codex/
   ```
2. **Lance Codex en arrière-plan**, puis continue ton propre lot sans l'attendre :
   ```bash
   codex exec --full-auto -C ../zteam-codex \
     -c sandbox_workspace_write.network_access=true \
     "Lis LOT-CODEX.md et CAHIER-DES-CHARGES.md, puis exécute ton lot jusqu'au bout sans poser de question." \
     > ../codex-lot.log 2>&1 &
   ```
   Si la commande est refusée (par exemple parce que l'option `-c` n'est pas reconnue), relance-la
   sans cette option.
3. **Ton lot**, dans `../zteam-claude` : fais-le en suivant le cahier des charges. Fais un commit
   à chaque étape et pousse ta branche.
4. Surveille Codex de temps en temps (`tail ../codex-lot.log`, `git -C ../zteam-codex log --oneline`).
   S'il s'arrête avant d'avoir fini, relance-le avec
   `codex exec … "Reprends LOT-CODEX.md là où tu t'es arrêté."`.

---

## 5. Phase 2 à 4 : relecture, fusion, qualification

### Phase 2 : relire le travail de Codex
Relis `git diff integration...codex/pages-qualite` comme un relecteur exigeant :
- le respect du partage des fichiers (aucun fichier du lot Claude modifié) ;
- l'exactitude des faits, comparés au cahier des charges (palmarès, noms, liens) ;
- la qualité des textes (passe-les dans Humanizer) ;
- le code : accessibilité, performance, pas de dépendance inutile, aucun secret dans le code ;
- les workflows : pas de mot de passe en clair, et un déploiement en production protégé (phase 6).

Pour chaque problème : demande la correction à Codex (2 allers-retours au maximum), ou corrige-le
toi-même. Traite aussi `DEMANDES-CODEX.md`.

### Phase 3 : fusionner
1. Ouvre une pull request pour chaque lot vers `integration`, avec `gh pr create` et une description claire.
2. Fusionne d'abord ton lot, puis celui de Codex, et règle les éventuels conflits.
3. Dans `integration`, intègre `seo/schema-club.json` dans le `<head>` de l'accueil, puis fais une
   passe d'harmonisation : même style, même ton, mêmes composants partout.
4. Lance `npm run check` en local. Corrige jusqu'à ce que tout passe.

### Phase 4 : qualification et test utilisateur
1. Pousse `integration`. Le workflow `deploy-qualif.yml` publie le site en qualification.
   Vérifie son résultat avec `gh run watch`.
2. Fais passer les tests Playwright **sur l'adresse de qualification**.
3. Fais un **test utilisateur**, en simulant trois visiteurs avec Playwright, sur mobile (390 px)
   puis sur ordinateur :
   - **un débutant** qui ne connaît pas le JJB : comprend-il ce que c'est, trouve-t-il le planning
     et l'essai gratuit ?
   - **un parent** qui cherche un cours pour enfant : trouve-t-il les cours Kidz, les tarifs et le
     lien HelloAsso ?
   - **un compétiteur** : trouve-t-il les professeurs, les champions et la Z Pro Team ?
   Pour chacun, mesure le nombre de clics, les blocages et ce qui manque.
4. Corrige, redéploie en qualification, puis refais les tests. Arrête-toi quand tout passe
   (3 tours au maximum).

---

## 6. Phase 5 et 6 : mise en production

1. **Prérequis** à vérifier :
   - `gh secret list` doit contenir `OVH_FTP_HOST`, `OVH_FTP_USER`, `OVH_FTP_PASSWORD` et
     `OVH_FTP_DIR`. S'il en manque, **arrête-toi ici** et donne à Hadi la liste exacte à créer
     (Settings → Secrets and variables → Actions).
   - L'environnement GitHub `production` doit exiger l'approbation de Hadi. Crée-le s'il manque :
     `gh api -X PUT repos/{owner}/{repo}/environments/production` avec Hadi comme relecteur
     obligatoire (`reviewers`). Trouve son identifiant GitHub avec `gh api user`.
2. Le workflow `deploy-prod.yml` doit, dans cet ordre :
   1. télécharger la production actuelle et la garder en **artefact de sauvegarde** (90 jours) ;
   2. attendre l'**approbation de Hadi** (environnement `production`) ;
   3. déployer par FTP ;
   4. lancer les tests de fumée Playwright sur https://zteambjj.com ;
   5. en cas d'échec, **restaurer automatiquement la sauvegarde**.
3. Ouvre la pull request `integration` → `main` avec un résumé clair des changements, les captures
   avant/après et le lien de qualification. Fusionne-la (Hadi a validé ce fonctionnement dans ce brief).
4. Le déploiement attend l'approbation : **préviens Hadi** dans ton message final, avec le lien de
   qualification et le lien du run GitHub Actions à approuver. Quand il a approuvé, vérifie le run
   et les tests de production (`gh run watch`), puis complète le rapport.

---

## 7. Rapport final (`RAPPORT.md`, en français simple)

- Ce qui a changé, page par page, avec les captures avant/après (`rapports/captures/`).
- Qui a fait quoi (Claude / Codex) et ce que tu as corrigé dans le travail de Codex.
- Les résultats des tests : automatiques, utilisateur, qualification, production.
- Les liens : la qualification, les pull requests, le run de production.
- **À fournir par Hadi** : la liste des `[À COMPLÉTER]` qui restent.
- **Comment revenir en arrière** : relancer `deploy-prod.yml` sur le commit précédent, ou restaurer
  l'artefact de sauvegarde.
