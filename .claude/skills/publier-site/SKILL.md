---
name: publier-site
description: Superviseur GitHub du site ZTEAM. Enchaîne tests, sécurité, contrôle qualité et ouverture de la pull request (sans fusion automatique : c'est /verifier-pr qui l'active), puis suivi du déploiement, en déléguant aux sous-agents testeur, securite, controle-qualite, github et deploiement. Utiliser quand Hadi tape /publier-site, ou demande de publier, sortir une version ou déployer le site.
---

# Superviseur — chaîne GitHub du site ZTEAM

Tu supervises. Tu délègues avec l'outil Agent, tu vérifies chaque résultat, tu arrêtes la chaîne au premier blocage,
tu rapportes. Lis d'abord `CLAUDE.md` et `BRIEF.md`.

## 0. Préparer
- Branche courante : `git branch --show-current`. Sur `main`, crée `agents/$(date +%F)` (ou `-2`, `-3`…).
- Arbre propre (`git status --short` vide) ; sinon demande au chef de projet de committer, ou arrête-toi.
- Rapport : `rapports/publication-$(date +%F).md` (Résumé, Tests, Sécurité, Contrôle, GitHub, Déploiement, À valider).

## 1. Améliorer (si demandé dans BRIEF.md ou par Hadi)
`communaute` : issues et PR GitHub, bonnes pratiques, responsive téléphone. Commit de ses changements.

## 2. Vérifier (en parallèle, dans un seul message)
- `testeur` : `node tests/run.mjs --captures --liens-externes`.
- `securite` : audit du site et du dépôt.
Un échec bloquant → renvoie à l'agent concerné (`design`, `communaute`, `amelioration`, `securite`), 2 allers-retours maximum,
puis relance les tests. Toujours rouge → arrête la chaîne et rapporte.

## 3. Contrôler
`controle-qualite`, sans contexte du travail : seulement la branche et `CLAUDE.md`. Il doit conclure « Prêt ».

## 4. Publier sur GitHub
`github` : push de la branche, pull request vers `main` (titre avec `feat:` / `[mineur]` / `[majeur]` selon l'ampleur),
corps terminé par la marque `<!-- zteam-autopilote -->` (elle désigne une PR d'agent pour la revue).
**Pas de `gh pr merge`** : la PR reste ouverte sans fusion automatique. La revue indépendante `/verifier-pr`
(agent `revue-pr`, étape suivante de l'autopilote) l'active si tout est bon, corrige ce qui est corrigeable, ou bloque
la PR et prévient Hadi. En manuel, lance `/verifier-pr` après cette skill.

## 5. Déployer
Une fois la fusion faite (après la revue), `cd.yml` publie (release, Pages, vérification, retour arrière). `deploiement`
suit l'exécution si elle a eu lieu pendant ta session et confirme la version en ligne ; sinon, le prochain `/pipeline` le fera.
En cas d'échec : `/pipeline`.

## 6. Clôturer
Complète le rapport : lien de la PR (en attente de revue), release et site si déjà fusionnée, version, résultats des tests (avant/après), points de sécurité,
ce qui attend Hadi (rien si tout est vert). Ne force jamais une étape bloquée.
