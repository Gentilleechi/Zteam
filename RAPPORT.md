# Rapport V2 : corrections après la version 17

Brief : `BRIEF-V2-CORRECTIONS.md` (Hadi, 6 déc. 2026). Chef de projet : Claude Code. Exécutants : Claude Code (lots A–D, correctif, intégration) et Codex (lots E–F).

## Ce qui a changé

### Étape 0 : correctif immédiat (v1.0.18, en ligne le 6 déc. 2026 à 21 h 48)
- Plus aucune mention entre crochets sur le site : les phrases sont reformulées sans l'information manquante.
- Grades : Mehdi, Ilyes, Momen et Hadi en ceinture noire 2ᵉ degré ; Laurie et Basile en 1ᵉʳ degré.
- Ordre de l'équipe : Mehdi (professeur principal), Ilyes, Momen, Hadi, Laurie, Basile.
- Boutons « Voir sur la carte » et « Itinéraire » (Google Maps, sans clé ni cookie) pour les deux lieux, sur chaque page.
- Test bloquant `tests/mentions.sh`, dans `npm run check` et dans la CI (job `securite`, contrôle requis).

### Ouverture du site (lot A–B, Claude)
- `js/samurai-scroll.js` et `css/samurai-scroll.css` d'origine restaurés (inchangés depuis v1.0.16), avec un petit ajout :
  un mode « samouraï seul » devant une image fixe, et l'événement `samurai:coupe` au coup de sabre.
- Le samouraï apparaît devant le vieux tatami, porte son coup (déchirure du papier), puis disparaît.
- Le tatami reste en fond, derrière toutes les sections de l'accueil : c'est le même dojo que la vidéo, sans le samouraï
  (`video/dojo-*.avif|webp`, 17 à 82 Ko). Mouvement de caméra très lent (52 s), lumière des lanternes qui respire (9 s),
  uniquement en `transform` et `opacity`. Un bouton « Pause » arrête ce mouvement.
- Mouvement réduit : image fixe du tatami, pas de samouraï, titre visible tout de suite.
- Le titre Z-TEAM en arc (police Anton, courbe d'origine) revient en rouge, au premier plan, une fois le coup porté.
  Repli : il apparaît au bout de 5 s si la vidéo ne se charge pas, et à 6 s si les scripts ne se chargent pas.
- Lisibilité : voiles sombres localisés derrière les blocs de texte, ombre portée légère, graisse relevée.

### Barre du haut (lot C, Claude)
- Pleine largeur, logo Z-TEAM blanc (`media/logo-blanc.png`) de 52 px, nom en blanc, sur toutes les pages.

### Ergonomie et intégration (lot D, Claude)
- Textes de l'accueil fournis par Codex (`contenus/accueil.md`) et photos retouchées (`contenus/photos-accueil.md`) intégrés.
- Mehdi mis en avant sur l'accueil (carte plus large) et sur `/professeurs` (grande photo, texte plus long).
- Correction d'un défaut de la v1.0.17 : dans Chrome, les photos de l'accueil (cadres `reveal-mask`) n'apparaissaient
  jamais, car leur `clip-path` les rendait « invisibles » pour l'observateur de défilement.

### Textes et photos (lots E–F, Codex)
- Textes réécrits : accueil, club, professeurs, champions, tarifs. Phrases courtes, concrètes, une invitation à agir par bloc.
- Photos retouchées : portraits 4:5, photos d'action 3:2, même étalonnage, netteté légère, 100 variantes AVIF + WebP
  dans `assets/img/opt/*-v2-*` (la plus lourde : 187 Ko). Détail dans `RAPPORT-CODEX.md`, section V2.

## Photos et vidéos : source
- Photos : uniquement les fichiers déjà fournis par Hadi (`assets/instagram/`, voir `autorisations.md`) et ceux déjà en ligne.
- **Récupération Instagram non faite** : le téléchargement avec gallery-dl et la session du navigateur a été refusé par le
  contrôle de sécurité de Claude Code. Le brief prévoyait ce repli (« si Instagram bloque, prends ce qui est déjà sur le site »).
  Pour la faire, Hadi doit l'autoriser explicitement dans une session.
- Image du dojo sans samouraï : produite à partir d'une image de la vidéo du samouraï (Runway, 20 crédits ; budget 150).
- Extraits vidéo pour les fonds de section : **non livrés**. La seule vidéo locale (`assets/video/source.mp4`, 6 s) ne montre
  que le samouraï, sans projection ni contrôle au sol.

## Captures
- Avant (v1.0.17) et après (V2), ouverture et pages : `rapports/captures/v2/`.
- Vidéo de l'ouverture (Playwright) : `rapports/captures/v2/ouverture-*.webm`.

## Ce qui reste incertain (uniquement ici, jamais sur le site)
| Sujet | Ce qui manque | Sur le site aujourd'hui |
|---|---|---|
| Dojo de Paris | adresse postale exacte et horaires | « Institut du Judo, Porte de Châtillon, 75014 Paris », lien carte sur ce libellé |
| Seif-Eddine Houmine | fédération des titres mondiaux 2024 et 2026 (IBJJF ou CFJJB) | « champion du monde en ceinture noire adulte » |
| Camille Mai-Tam Coué | nom du tournoi IBJJF de juillet 2026 ; fédération du titre européen de mars 2026 | « tournoi IBJJF », « championne d'Europe » |
| Basile Nonote | année de début du jiu-jitsu brésilien | non mentionnée |
| Laurie | année de début, parcours, compte Instagram (non ajouté : rien ne prouve publiquement qu'elle enseigne à la Z Team) | non mentionnés |
| Histoire | titres et années aux championnats de France ; liste des clubs affiliés | formulations générales |
| Noms | nom de famille de Hakim ; orthographe de « Zakaria Arabe » | « Hakim » ; « Zakaria Arabe » |
| Vidéos de fond | séquences de combat autorisées (projection, contrôle au sol) | photos à la place |
