# Site ZTEAM — règles pour Claude Code

Site vitrine du club **Z TEAM**, jiu-jitsu brésilien à Boulogne-Billancourt depuis 2002.
Domaine : zteambjj.com. Instagram : @zteambjj. Adhésions : HelloAsso.

## Organisation des agents

Le chef de projet est la session principale, lancée par la commande `/ameliorer-site`.
Il délègue aux sous-agents de `.claude/agents/` :

| Agent | Rôle |
|---|---|
| `design` | Identité visuelle, mise en page, typographie, animations, fluidité visuelle |
| `photo` | Photos de l'équipe (export Instagram), tri, droits, optimisation, fonds de section |
| `video` | Vidéo samouraï + jiujitsukas via Runway, découpe en 2 clips, encodage web |
| `amelioration` | Performance, accessibilité, SEO, contenu à jour, liens (HelloAsso, planning) |
| `controle-qualite` | Vérification indépendante avant toute proposition de mise en ligne |

## Règles absolues

1. **Jamais de mise en ligne automatique.** Tout le travail se fait sur une branche git `agents/AAAA-MM-JJ`.
   La fusion et la publication sont faites par Hadi, après lecture du rapport.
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
7. **Fluidité d'abord** : 60 images/s au défilement sur mobile moyen de gamme, LCP < 2,5 s,
   respect de `prefers-reduced-motion`.

## Fichiers clés

- `BRIEF.md` : les demandes d'Hadi pour la prochaine exécution (lu en premier).
- `prompts/runway-samurai.md` : le script vidéo de référence.
- `js/samurai-scroll.js`, `css/samurai-scroll.css` : la boucle samouraï au défilement.
- `rapports/` : un rapport par exécution, écrit par le chef de projet.
