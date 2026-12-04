# Journal des versions

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions [SemVer](https://semver.org/lang/fr/).

## [Non publié]
### Sécurité
- Politique de contenu (CSP) injectée dans la page publiée par `scripts/construire.sh` (`scripts/injecter-csp.mjs`), avec empreintes sha256 des scripts inline recalculées à chaque construction ; testée sur la sortie réelle (tests/run.mjs, tests/securite.sh). Ferme #7.

### Chaîne CI/CD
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
