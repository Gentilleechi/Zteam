---
name: publier-site
description: Superviseur GitHub du site ZTEAM. Enchaîne tests, sécurité, contrôle qualité, publication GitHub (PR puis release) et suivi du déploiement, en déléguant aux sous-agents testeur, securite, controle-qualite, github et deploiement. Utiliser quand Hadi tape /publier-site, ou demande de publier, sortir une version ou déployer le site.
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
`github` : push de la branche et pull request vers `main`. **Stop** : Hadi relit et fusionne.
Si Hadi a déjà fusionné (ou le demande dans `BRIEF.md`) : `github` crée la release `vX.Y.Z` (CHANGELOG, tag, notes).

## 5. Déployer
La release déclenche `.github/workflows/deploy.yml`, qui attend l'approbation d'Hadi.
`deploiement` suit le workflow et vérifie le site en ligne après approbation.

## 6. Clôturer
Complète le rapport : liens PR / release / site, version, résultats des tests (avant/après), points de sécurité,
ce qu'Hadi doit faire maintenant (relire la PR, approuver le déploiement). Ne force jamais une étape bloquée.
