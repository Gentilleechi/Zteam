# Site ZTEAM — règles pour Claude Code

Site vitrine du club **Z TEAM**, jiu-jitsu brésilien à Boulogne-Billancourt depuis 2002.
Domaine : zteambjj.com. Instagram : @zteambjj. Adhésions : HelloAsso.

## Organisation des agents

Trois superviseurs, lancés par une commande (ou par l'autopilote planifié, `scripts/autopilote.sh`) :
- `/ameliorer-site` : le **chef de projet** (contenu, photos, vidéo, design).
- `/publier-site` : le **superviseur de publication** (tests, sécurité, contrôle, pull request).
- `/pipeline` : le **superviseur CI/CD** (état de la chaîne GitHub, corrections, déploiement, incidents).

Ils délèguent aux sous-agents de `.claude/agents/` :

| Agent | Rôle |
|---|---|
| `design` | Identité visuelle, mise en page, typographie, animations, fluidité visuelle |
| `photo` | Photos de l'équipe (export Instagram), tri, droits, optimisation, fonds de section |
| `video` | Vidéo samouraï + jiujitsukas via Runway, découpe en 2 clips, encodage web |
| `amelioration` | Performance, accessibilité, SEO, contenu à jour, liens (HelloAsso, planning) |
| `controle-qualite` | Vérification indépendante avant toute proposition de mise en ligne |
| `communaute` | Issues et PR GitHub, bonnes pratiques open source, responsive téléphone (sans toucher au design ni aux médias) |
| `testeur` | Tests automatiques `tests/run.mjs`, en local et sur GitHub Actions |
| `securite` | Secrets, SRI, politique de contenu, workflows et réglages du dépôt |
| `github` | Push, pull requests, CHANGELOG, tags et releases GitHub |
| `cicd` | Workflows GitHub Actions : intégration continue, livraison, surveillance, CodeQL, Dependabot ; corrige les échecs |
| `deploiement` | Suivi du déploiement GitHub Pages après approbation d'Hadi, vérification en ligne, retour arrière |

## Skills : à utiliser d'office, sans attendre qu'on le demande

Ces skills sont installés pour tout le PC (`~/.claude/skills`, voir `~/.claude/CLAUDE.md`), pas dans ce dépôt. Avant une tâche, choisis le ou les skills qui correspondent et invoque-les (outil `Skill`). Sous-agents compris.

| Tâche | Skill(s) |
|---|---|
| Créer, refaire, critiquer ou auditer une section / le design | `impeccable` (sous-commandes : critique, audit, polish, layout, typeset, harden…) ; `frontend-design` pour une nouvelle direction visuelle |
| Ajouter ou régler une animation, un effet au défilement | `improve-animations`, `animate`, `choreograph`, `animation-performance` |
| Le site « semble lent » ou trop animé | `remove-animations`, `animation-performance`, `fix-layout-shift` |
| Relire une animation avant PR | `review-animations` |
| Rendu et gestes sur téléphone | `mobile-native`, `gestures` |
| Chercher des défauts d'interface | `break-ui`, puis `impeccable audit` |
| Revue d'accessibilité / bonnes pratiques UI | `web-design-guidelines` |
| Vérifier dans un vrai navigateur | Playwright MCP (`mcp__playwright__*`) en plus de `node tests/run.mjs` |

Le hook Impeccable signale les défauts de design après chaque modification : corrige-les ou justifie dans le rapport.
Le contexte produit (public, but n°1 = séance d'essai) est dans `PRODUCT.md`. Non pertinents ici : `write-swift`, `animate-expo`, `apple-design` (natif).

## Règles absolues

1. **Livraison continue encadrée** (choix d'Hadi, 3 déc. 2026 : chaîne autonome).
   Tout le travail se fait sur une branche (`agents/AAAA-MM-JJ`, `ci/…`), jamais directement sur `main` (protégée).
   Une PR n'est fusionnée qu'en **fusion automatique** (`gh pr merge --auto --squash`), donc seulement quand les
   contrôles requis `tests` et `securite` sont verts, et après le verdict « Prêt » de `controle-qualite`.
   La fusion déclenche `cd.yml` : release, mise en ligne, vérification, retour arrière automatique si besoin.
   Interrupteur d'Hadi : variable `DEPLOIEMENT_AUTO=false` ; s'il est posé, aucun déploiement automatique.
2. **Budget Runway** : 150 crédits maximum par exécution, sauf accord écrit d'Hadi dans `BRIEF.md`.
   Avant toute génération, vérifier le plan et les crédits (outil `mcp__claude_ai_Runway__whoami`).
3. **Pas de collecte automatique sur Instagram** (interdit par les conditions d'Instagram).
   Les photos viennent uniquement du dossier `assets/instagram/`, rempli par Hadi.
4. **Droit à l'image** : aucune photo d'enfant identifiable sans autorisation parentale notée dans
   `assets/instagram/autorisations.md`. En cas de doute, la photo est écartée.
5. **Conserver l'identité** : même samouraï, mêmes jiujitsukas (le groupe de filles et le duo de garçons),
   même tatami, même ambiance. On améliore, on ne remplace pas.
6. **Ne rien inventer** : horaires, tarifs, palmarès, noms de professeurs viennent de Hadi ou du site actuel.
   Toute information manquante est listée dans le rapport, jamais devinée.
7. **Tests verts avant toute pull request ou release** : `node tests/run.mjs`. On corrige le site, pas le test.
8. **Aucun secret** dans le dépôt, jamais de `git push --force`, jamais de suppression distante sans accord écrit.
9. **Fluidité d'abord** : 60 images/s au défilement sur mobile moyen de gamme, LCP < 2,5 s,
   respect de `prefers-reduced-motion`.

## Fichiers clés

- `BRIEF.md` : les demandes d'Hadi pour la prochaine exécution (lu en premier).
- `prompts/runway-samurai.md` : le script vidéo de référence.
- `js/samurai-scroll.js`, `css/samurai-scroll.css` : la boucle samouraï au défilement.
- `rapports/` : un rapport par exécution, écrit par le chef de projet.
- `tests/run.mjs` : les tests automatiques (Node 22 + Google Chrome, sans installation). Supprime toujours son profil Chrome
  et sa construction dans `/tmp`, même en cas d'échec ou d'arrêt, et efface les restes de plus de 2 h des anciens lancements.
  **Captures ponctuelles** : passe par `node tests/run.mjs --captures`. Si un script à part est vraiment nécessaire, crée le profil
  Chrome avec `mktemp -d` / `mkdtempSync` et supprime-le à la fin, même en cas d'erreur (`trap ... EXIT` / `finally`).
  Jamais de profil laissé dans `/tmp` (quota de 6 Go, il a déjà bloqué des installations).
- `.github/workflows/` : `ci.yml` (tests + sécurité + simulation de la chaîne), `cd.yml` (release + GitHub Pages
  + vérification + archivage du site vérifié + retour arrière), `surveillance.yml` (chaque jour, clôt l'alerte une fois rétabli),
  `codeql.yml`, `dependabot-fusion.yml`, `sauvegarde.yml` (chaque lundi, bundle + issues/PR en artefact 90 jours),
  `ovh.yml` (envoi SFTP vers OVH `www` après chaque livraison réussie, sans suppression ; inactif tant que `DEPLOIEMENT_OVH` ≠ `true`).
- `scripts/` : `release.sh` (versions « ceintures », point de retour = version servie), `construire.sh`,
  `preparer-version.sh` (archive vérifiée de la release, sinon reconstruction), `attendre-artefact.sh` (avant deploy-pages), `verifier-en-ligne.sh`,
  `autopilote.sh` (cycle planifié), `sauvegarde.sh` (sauvegarde locale, minuteur `scripts/systemd/zteam-sauvegarde.timer`).
- `tests/chaine.sh` : simulation locale du retour arrière et du choix du point de retour (`bash tests/chaine.sh`).
- Retour arrière : vers la version **servie avant** le déploiement (pas forcément le tag précédent), vérifié après coup.
  Exercice sans effet en ligne : `gh workflow run cd.yml -f exercice=true` (exécution rouge par construction, `retour-arriere` vert).
- Restauration : `LISEZMOI.md`, section « Sauvegardes et restauration ».
- Site en ligne : https://gentilleechi.github.io/Zteam/ (version servie : `version.txt`).
- `CHANGELOG.md` : journal des versions, tenu par l'agent `github`.
