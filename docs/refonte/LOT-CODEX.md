# Lot Codex : pages de détail et outillage qualité (refonte ZTEAM)

Tu es développeur en renfort. Le chef de projet est **Claude Code** : il relira et fusionnera
ton travail. Tu travailles **uniquement** dans ce dossier, sur la branche `codex/pages-qualite`.
Les exigences complètes sont dans `CAHIER-DES-CHARGES.md`.

## Règles
- Ne pose aucune question. Fais une hypothèse raisonnable et note-la dans `RAPPORT-CODEX.md`.
- N'invente aucun fait. Quand une information manque, écris `[À COMPLÉTER : …]`.
- **Ne modifie que tes fichiers** (voir la liste ci-dessous). Ne touche jamais à `index.html`,
  `club/`, `assets/css/tokens.css`, `assets/css/base.css`, `assets/css/accueil.css`,
  `assets/css/club.css`, `assets/js/`, ni à l'en-tête et au pied de page du gabarit. Si tu as
  besoin d'y changer quelque chose, écris ta demande dans `DEMANDES-CODEX.md`.
- Fais un commit à chaque étape, puis `git push -u origin codex/pages-qualite`.
  Ne fusionne rien et ne déploie rien.
- Aucun mot de passe ni secret dans le code : les workflows lisent les secrets GitHub
  `OVH_FTP_HOST`, `OVH_FTP_USER`, `OVH_FTP_PASSWORD` et `OVH_FTP_DIR`.
- Avant de commencer, vérifie que tu as les skills frontend-design, Impeccable, les skills d'Emil
  Kowalski, Humanizer et Watch, et le serveur MCP Playwright. Installe ceux qui manquent (commandes
  ci-dessous), puis ouvre leur `SKILL.md` et applique-les.
  ```bash
  npx -y skills@latest add anthropics/skills --skill frontend-design -g -a codex -y
  npx -y skills@latest add pbakaus/impeccable -g -a codex -y
  npx -y skills@latest add emilkowalski/skills -g -a codex -y
  npx -y skills@latest add blader/humanizer -g -a codex -y
  npx -y skills@latest add bradautomates/claude-video --skill watch -g -a codex -y
  codex mcp add playwright -- npx @playwright/mcp@latest
  ```

## Tes tâches, dans l'ordre

1. **Pages de détail** (gabarit `templates/page.html`, styles dans `assets/css/pages-detail.css`,
   en réutilisant les variables de `tokens.css`) :
   - `professeurs/index.html` : une fiche par professeur, classée par grade (cahier des charges, section 3.3) ;
   - `champions/index.html` : une fiche par champion, avec son palmarès (section 3.4) ;
   - `tarifs/index.html` : toutes les formules, avec pour chacune son lien HelloAsso. Reprends les tarifs
     et les liens du site actuel, sans en inventer.
   Passe les textes dans Humanizer.
2. **Images** : `scripts/optimiser-images.sh`, qui convertit les photos existantes en WebP et AVIF
   (largeurs 480, 960, 1600) dans `assets/img/opt/`. Lance-le.
3. **Vidéo** : `scripts/preparer-clips.sh` (cahier des charges, section 5). Si `video/DROITS.txt`
   contient `AUTORISE=oui` et que l'URL YouTube est connue, produis les clips. Sinon, prépare
   seulement le script et une image d'affiche en noir et blanc.
4. **Tests** : Playwright (`tests/`), avec une adresse de site configurable (`BASE_URL`), pour pouvoir
   tester en local, en qualification et en production. Ils vérifient :
   - la navigation entre toutes les pages et l'absence de liens cassés ;
   - la présence des liens HelloAsso sur `/tarifs` ;
   - l'absence d'erreurs dans la console ;
   - l'absence de débordement horizontal en 390, 768 et 1440 px, avec des captures ;
   - le comportement avec les animations réduites ;
   - un groupe de tests de fumée rapides (`@smoke`), pour la production.
   Ajoute `npm run check` : tests, liens, poids des pages, accessibilité de base.
5. **Workflows GitHub Actions** (`.github/workflows/`) :
   - `check.yml` : `npm run check` à chaque push et pull request ;
   - `deploy-qualif.yml` : à chaque push sur `integration`, publication en qualification.
     Si le dépôt est public, sur GitHub Pages. S'il est privé, par FTP dans `${OVH_FTP_DIR}/recette/`,
     avec un `.htaccess` qui envoie `X-Robots-Tag: noindex` ;
   - `deploy-prod.yml` : à chaque push sur `main`. Dans cet ordre :
     1. sauvegarde de la production actuelle par FTP (lftp mirror), gardée en artefact 90 jours ;
     2. passage par `environment: production` (c'est là que Hadi approuve) ;
     3. déploiement FTP (lftp mirror, sans `.git`, `tests`, `node_modules`, `scripts` ni fichiers `.md`) ;
     4. tests de fumée sur https://zteambjj.com ;
     5. en cas d'échec, restauration automatique de la sauvegarde.
6. **Référencement** : `sitemap.xml` (toutes les pages), `robots.txt`, et `seo/schema-club.json`
   (schema.org `SportsClub`, avec les 2 sites : Boulogne et Paris 14ᵉ). Claude l'intégrera dans la page.
7. **Amélioration continue** : `docs/AMELIORATION-CONTINUE.md`, qui contient la liste des contrôles
   avant chaque mise en ligne, la procédure de retour en arrière, et les idées d'amélioration classées
   par impact.
8. Termine par `RAPPORT-CODEX.md` : ce qui a été fait, les hypothèses, ce qui reste à compléter, et
   les résultats des tests.
