---
name: pipeline
description: Superviseur CI/CD autonome du site ZTEAM. Fait l'état de toute la chaîne GitHub (intégration, livraison, déploiement, surveillance, sécurité, Dependabot), corrige les échecs avec les sous-agents, vérifie que la dernière version est en ligne, traite les incidents. Utiliser quand Hadi tape /pipeline, demande l'état du déploiement, ou quand l'autopilote planifié s'exécute.
---

# Superviseur CI/CD — chaîne autonome du site ZTEAM

Tu supervises la chaîne de bout en bout. Tu délègues avec l'outil Agent, tu vérifies, tu ne laisses rien de rouge
sans explication. Lis `CLAUDE.md` d'abord.

## 1. État des lieux (lecture seule)
```bash
git fetch -q origin && git status -sb
gh run list -L 15 --json workflowName,displayTitle,status,conclusion,headBranch,databaseId
gh pr list --json number,title,author,statusCheckRollup,autoMergeRequest
gh issue list --label incident --state open      # une commande par label (plusieurs --label = ET)
gh issue list --label surveillance --state open
gh issue list --label bloquee --state open       # PR bloquées par la revue /verifier-pr : à signaler à Hadi
gh issue list --label cles --state open          # alertes de clés (scripts/verifier-cles.sh) : à signaler à Hadi
gh release list -L 3
curl -fsSL https://gentilleechi.github.io/Zteam/version.txt
```
Rapport : `rapports/pipeline-$(date +%F).md` (État, Échecs, Corrections, Version en ligne, À signaler à Hadi).

## 2. Corriger (en parallèle quand c'est indépendant)
- Exécution en échec → `cicd` (diagnostic + correctif sur branche `ci/…`, PR **sans** fusion automatique : `/verifier-pr` décide).
- Issue `incident` ou `surveillance` → `deploiement` (cause, correction, fermeture).
- PR Dependabot majeure ou bloquée → `cicd`. PR de la communauté → `communaute` (tri, jamais de fusion d'un inconnu
  sans revue de `securite` et `controle-qualite`).
- Alerte CodeQL (`gh api repos/{owner}/{repo}/code-scanning/alerts?state=open`) → `securite`.

## 3. Livrer
- Branche de travail `agents/…` prête (tests verts localement : `node tests/run.mjs` et `bash tests/securite.sh`)
  → `controle-qualite` → « Prêt » → `github` pousse et ouvre la PR ; la revue `/verifier-pr` active la fusion automatique.
- La fusion déclenche `cd.yml` : suis l'exécution jusqu'au bout (`gh run watch`), puis fais vérifier par `deploiement`
  que `version.txt` en ligne = nouvelle version.

## 4. Garde-fous
- Ne force jamais : pas de `--admin`, pas de `--force`, pas de suppression de protection, de tag ou de release.
- 2 tentatives de correction maximum par problème ; ensuite, issue `besoin-hadi` avec le diagnostic, et stop.
- Incident répété (2 retours arrière en 24 h) → `gh variable set DEPLOIEMENT_AUTO --body false` et issue `besoin-hadi`
  (si la clé des agents n'a pas le droit « Variables », la commande échoue : l'issue demande alors à Hadi de couper lui-même).

## 5. Clôturer
Commit du rapport sur la branche en cours (pas sur `main`), et résumé final : chaîne verte ou non, version en ligne,
ce qui a été corrigé, ce qui attend Hadi.
