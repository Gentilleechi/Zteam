# Site ZTEAM — règles pour Claude Code

Site vitrine du club **Z TEAM**, jiu-jitsu brésilien à Boulogne-Billancourt depuis 2002.
Domaine : zteambjj.com. Instagram : @zteambjj. Adhésions : HelloAsso.

## Organisation des agents

Deux superviseurs, lancés par une commande :
- `/ameliorer-site` : le **chef de projet** (contenu, photos, vidéo, design).
- `/publier-site` : le **superviseur GitHub** (tests, sécurité, contrôle, publication, déploiement).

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
| `deploiement` | Suivi du déploiement GitHub Pages après approbation d'Hadi, vérification en ligne, retour arrière |

## Règles absolues

1. **Jamais de mise en ligne automatique.** Tout le travail se fait sur une branche git `agents/AAAA-MM-JJ`.
   La fusion et la publication sont faites par Hadi, après lecture du rapport.
   Les agents peuvent pousser une branche et ouvrir une pull request ; ils ne poussent jamais sur `main`,
   ne fusionnent pas, et le déploiement attend toujours l'approbation d'Hadi (environnement GitHub `production`).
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
- `tests/run.mjs` : les tests automatiques (Node 22 + Google Chrome, sans installation).
- `.github/workflows/` : `ci.yml` (tests à chaque PR), `deploy.yml` (GitHub Pages à chaque release, avec approbation).
- `CHANGELOG.md` : journal des versions, tenu par l'agent `github`.
