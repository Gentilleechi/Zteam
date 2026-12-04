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
