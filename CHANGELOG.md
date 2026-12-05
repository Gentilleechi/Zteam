# Journal des versions

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions [SemVer](https://semver.org/lang/fr/).

## [Non publié]
### Ajouté
- Structure et ergonomie inspirées de sites sportifs de référence (patterns seulement, palette et univers ZTEAM conservés) :
  navigation numérotée 01–11 partagée par le menu plein écran, l'index latéral et une barre d'action persistante sur téléphone ;
  barre de progression et en-tête plein au défilement ; méga-menu « Les cours » sur ordinateur ; aperçu photo et accès rapides
  (planning filtré) dans le menu plein écran ; grille de 4 cartes disciplines calibrées 3:4 (rail à glisser 4:5 sur téléphone) ;
  galerie à défilement horizontal épinglé avec visionneuse plein cadre ; bandeau plein écran avec parallaxe légère ; plan du site en pied de page.
- Vignettes calibrées `media/vignettes/` (cartes 720×960, galerie 800×1200, WebP).

### Ajouté (déploiement)
- Envoi du site vers l'hébergement OVH en SFTP (`.github/workflows/ovh.yml`, `scripts/envoyer-ovh.sh`) : après chaque livraison réussie sur `main`, sans suppression distante, empreinte du serveur épinglée, mode test et lancement manuel ; inactif tant que `DEPLOIEMENT_OVH` n'est pas à `true`.

### Sécurité
- Politique de contenu (CSP) injectée dans la page publiée par `scripts/construire.sh` (`scripts/injecter-csp.mjs`), avec empreintes sha256 des scripts inline recalculées à chaque construction ; testée sur la sortie réelle (tests/run.mjs, tests/securite.sh). Ferme #7.

### Chaîne CI/CD
- **Revue avant fusion** : nouvelle skill `/verifier-pr` et agent `revue-pr`, dernière étape de l'autopilote. `/publier-site`
  et `/pipeline` ouvrent les PR **sans** fusion automatique ; la revue relit chaque PR d'agent (diff, CI, tests, secrets, CSP,
  droit à l'image, zones interdites `.github/`, `scripts/`, `.claude/`), corrige ce qui est sûr, active la fusion automatique
  si tout est bon, sinon **bloque** (fusion désactivée, label `bloquee`, issue « Anomalie PR #N » assignée à Hadi, notification).
- **Clé des agents : GitHub App** (`scripts/creer-app-github.sh`, flux « manifest », 2 clics) ; `scripts/jeton-app.sh` fournit
  des jetons d'installation d'1 h limités au dépôt (JWT RS256 signé par openssl), utilisés en priorité par `autopilote.sh`
  (régénérés à chaque appel de `gh` et de `git`) ; l'ancien jeton fine-grained ne sert plus que si l'App n'est pas configurée.
- Contrôle quotidien des clés : agent `cles`, `scripts/verifier-cles.sh`, minuteur `scripts/systemd/zteam-cles.timer`
  (alerte à J-7 de l'échéance de l'ancien jeton, panne de l'App ; jamais de secret affiché).
- `autopilote.sh` : outils autorisés réduits étape par étape (seule la revue peut activer ou désactiver une fusion).
- Retour arrière fiable : il revient à la version **servie avant** le déploiement (lue dans `version.txt`), et non plus au tag
  précédent (qui pouvait être une version déjà retirée) ; un redéploiement manuel revient aussi à la version servie.
- Chaque version vérifiée en ligne est archivée dans sa release (`site-vX.Y.Z.tar`) ; le retour arrière remet ces fichiers
  exacts (reconstruction depuis le tag en secours), puis **vérifie** le site ; incident « GRAVE » si ce contrôle échoue.
- Vérification en ligne renforcée : la page servie doit être identique à la page construite (empreinte sha256, contournement
  du cache de 10 min de GitHub Pages), et chaque fichier référencé par la page est contrôlé (19 au lieu d'une liste fixe de 7).
- `release.sh` ignore les tags qui ne sont pas issus de `main`.
- Exercice de retour arrière sans effet en ligne : `gh workflow run cd.yml -f exercice=true`.
- `tests/chaine.sh` : simulation locale (dépôt jetable, serveur HTTP local) du choix du point de retour, d'une version cassée
  et du retour arrière ; lancée par le contrôle requis `securite`.
- `tests/securite.sh` : refuse toute expression `${{ }}` dans une commande `run:`, toute écriture accordée au niveau racine
  d'un workflow, et tout script shell syntaxiquement invalide.
- Surveillance : l'alerte est close automatiquement quand le site est rétabli.
- Premier exercice réel (4 déc. 2026) : la mise en ligne a échoué (`deploy-pages` a cherché l'artefact 20 ms après sa
  finalisation, « Found 0 artifact(s) ») ; le retour arrière s'est déclenché, a repris l'archive `site-v1.0.7.tar` et a
  été vérifié, sans changement en ligne. Corrigé : `scripts/attendre-artefact.sh` attend que l'artefact soit visible
  avant `deploy-pages` ; en exercice, un vrai échec de mise en ligne ouvre désormais un incident.

### Sauvegarde
- `scripts/sauvegarde.sh` : bundle git complet + archive des fichiers + empreintes sha256 dans `~/sauvegardes-zteam` (30 gardées),
  fichiers lisibles par toi seul, copies de travail des agents exclues ; minuteur quotidien `zteam-sauvegarde.timer`
  (systemd utilisateur, sans sudo) et sauvegarde au début de chaque cycle de l'autopilote.
- `sauvegarde.yml` : chaque lundi, bundle de toutes les branches et tags + issues, PR et releases en artefact (90 jours), en lecture seule.
- Procédure de restauration dans `LISEZMOI.md`.
- Déploiement continu : chaque fusion crée une version « ceinture », la met en ligne, la vérifie et revient en arrière si besoin.
- Surveillance quotidienne du site en ligne, analyse CodeQL, fusion automatique des mises à jour Dependabot.
- Actions GitHub à jour (checkout v7, setup-node v6, upload-artifact v7, Pages v5/v6) : corrige l'échec du déploiement de la v1.0.0.

## [1.0.0] « Ceinture blanche » · 2026-12-03
### Ajouté
- Boucle samouraï : le samouraï du dojo (vidéo choisie par le club) tranche, l'écran se déchire, le dojo reste en fond ; rejoué à chaque section.
- Versions vidéo légères pour téléphone.
- Planning 2026-2027 en HTML, filtrable.
- Référencement : titre, aperçu de partage, données structurées du club.
- Tests automatiques (`tests/run.mjs`) et chaîne GitHub (tests, sécurité, release, déploiement avec approbation).
### Sécurité et mobile
- Script externe Lenis protégé par SRI, boutons et filtres d'au moins 44 px pour le doigt.
