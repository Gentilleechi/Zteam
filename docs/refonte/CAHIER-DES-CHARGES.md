# Cahier des charges : refonte du site ZTEAM (zteambjj.com)

Document commun à **Claude Code** (chef de projet) et à **Codex** (développeur en renfort).
Il décrit **ce qu'il faut obtenir**. **Qui fait quoi, et dans quel ordre** est décrit dans
`BRIEF-CLAUDE.md` et `LOT-CODEX.md`.

Règle absolue : **n'invente aucun fait** (noms, dates, titres, palmarès, liens, prix). Quand une
information manque, écris `[À COMPLÉTER : …]` et ajoute-la au rapport.

Sauf mention contraire, les palmarès viennent des comptes Instagram, relevés le 6 décembre 2026.

---

## 1. Objectif

Le site est **trop chargé : 13 sections sur la page d'accueil**. Hadi veut :
- une **section héros** plus percutante, plus moderne, moins chargée, avec « plus de gueule » ;
- une **page d'accueil courte**, qui résume chaque sujet et renvoie vers des **pages dédiées**
  pour le détail ;
- un ordre de lecture pensé pour **quelqu'un qui ne connaît pas (ou peu) le JJB** ;
- des **textes réécrits** : plus clairs, plus fiers, plus humains ;
- des **vidéos de combat en noir et blanc** en arrière-plan ;
- des **photos qui apparaissent avec élégance**, sans effets gratuits ;
- une **chaîne de tests et d'amélioration continue**.

---

## 2. Nouvelle architecture

### Ordre de la page d'accueil (7 blocs maximum, dans cet ordre)

1. **Héros** : une phrase forte, une sous-phrase, un bouton principal (« Essai gratuit » ou
   « S'inscrire », au choix d'après l'existant) et un bouton secondaire « Voir le planning ».
   Vidéo de combat en noir et blanc en fond, sous un voile sombre. Peu de texte.
2. **Le jiu-jitsu brésilien, c'est quoi ?** 3 ou 4 phrases limpides (voir section 3.1).
3. **Notre histoire** : un résumé de quelques lignes et un lien vers `/club`.
4. **Planning** : à remonter ici. Lisible d'un coup d'œil sur mobile.
5. **Professeurs et encadrement** : une carte par professeur (photo, prénom, grade). Un clic ouvre
   `/professeurs`.
6. **Champions** : un aperçu (photo, nom, titre principal). Un clic ouvre `/champions`.
7. **Tarifs et inscription** : « à partir de… », le bouton HelloAsso et un lien vers `/tarifs`.
   Les infos pratiques (adresse, carte, contact, réseaux) vont dans le pied de page.

Les autres sections actuelles sont **déplacées vers les pages dédiées** ou **fusionnées**.
Ne supprime aucune information : déplace-la. Liste chaque déplacement dans le rapport.

### Pages dédiées à créer

| Page | Contenu |
|---|---|
| `/club` | L'histoire complète, l'affiliation GF Team et l'hommage à son maître, les valeurs |
| `/professeurs` | Une présentation par professeur, en grand, **classée par grade** : photo, grade, année de début, parcours, lien Instagram |
| `/champions` | Une fiche par champion : photo, titres, palmarès détaillé, lien Instagram |
| `/tarifs` | Toutes les formules (enfants, adultes, féminines…), avec pour chacune son lien **HelloAsso** |
| `/planning` (facultatif) | Seulement si le planning est trop long pour l'accueil |

Ces pages ont la même navigation, le même pied de page, un lien de retour vers l'accueil, et leurs
propres balises title et description. Ajoute-les au `sitemap.xml`.

---

## 3. Contenus

Écris en français, avec un ton chaleureux, fier et sobre. Pas de superlatifs creux, pas de tics
d'écriture IA (passe chaque texte dans Humanizer). Phrases courtes, lisibles sur mobile.

### 3.1 Le jiu-jitsu brésilien, en bref

Explique simplement :
- c'est un art martial et un sport de combat qui se pratique surtout au sol ;
- il est issu du judo et du jiu-jitsu japonais, et il a été développé au Brésil au XXᵉ siècle,
  notamment par la famille Gracie ;
- son principe : la technique, le levier et le placement permettent de contrôler un adversaire
  plus lourd ou plus fort ;
- la progression se fait par ceintures : blanche, bleue, violette, marron, noire (avec des
  ceintures spécifiques pour les enfants) ;
- il se pratique à tout âge, et chacun avance à son rythme.

### 3.2 L'histoire du club (faits à respecter, à mettre en récit)

- Le club existe **depuis 2002**.
- Il a commencé par le **grappling**, avec **Flavio Peroba**.
- Il est ensuite passé au **jiu-jitsu brésilien** avec **Hakim**
  ([@hakim.aito](https://www.instagram.com/hakim.aito/), « Aito Hakim » sur Instagram ; instructeur
  BJJ et MMA, coach certifié) `[À CONFIRMER : orthographe exacte du nom de famille]`.
- Puis **Zakaria Arabe** `[À VÉRIFIER : orthographe]` a été professeur du club pendant de longues années.
- Le club a formé **une cinquantaine de ceintures noires**, qui avaient commencé chez nous en ceinture
  de couleur, et dont plusieurs ont ensuite ouvert leurs propres clubs.
- Hadi présente le club comme l'un de ceux qui ont délivré le plus de ceintures noires en France,
  champion de France pendant des années, avec un gros palmarès. Formule-le de façon affirmée mais
  vérifiable, sans chiffres ni titres inventés. Ajoute `[À COMPLÉTER : titres et années]` là où un
  détail chiffré renforcerait le texte, et signale ces phrases dans le rapport pour validation.
- Aujourd'hui, le club est mené par **cinq professeurs** (section 3.3).
- Le club est **affilié à la GF Team** internationale. Rends hommage à son maître,
  **Julio Cesar Pereira** ([@juliogfteam](https://www.instagram.com/juliogfteam/)) : professeur de
  la GF Team, professionnel de l'éducation physique, **ceinture rouge et blanche 8ᵉ degré de
  jiu-jitsu** et ceinture noire de judo. Le club a pour lui un immense
  respect : il accueille nos élèves depuis des années et nous aide à progresser, par des échanges
  autour du sport, de son amélioration et de son émancipation.

### 3.3 Les professeurs

Garde l'orthographe des prénoms **telle qu'elle figure déjà sur le site**. En cas de doute, note-le.

| Professeur | Instagram | Début du JJB | Parcours et palmarès | Grade |
|---|---|---|---|---|
| **Hadi** | [@mha23jj](https://www.instagram.com/mha23jj/) | 2007, à la Z Team | Ceinture noire en 2018 | Noire `[degré à compléter]` |
| **Momen Ferrah** | [@momen_frh](https://www.instagram.com/momen_frh/) | 2008, à la Z Team | Ceinture noire en 2018. **N°1 du classement français ceintures noires** ; **médaille de bronze aux championnats du monde Master** ; **champion d'Europe Master** (or et argent) ; **champion de France Gi et No-Gi** | Noire `[degré à compléter]` |
| **Ilyes Barafane** | [@ilyesb_nj](https://www.instagram.com/ilyesb_nj/) | 2010, chez Mbongo | Ceinture noire en 2018 | Noire `[degré à compléter]` |
| **Mehdi Allaoui** | [@mehdi_lna](https://www.instagram.com/mehdi_lna/) | 2010, chez Mbongo | Ceinture noire depuis **juin 2018**, coach à la Z Team | Noire `[degré à compléter]` |
| **Basile Nonote** | [@basilebjj](https://www.instagram.com/basilebjj/) | `[À COMPLÉTER]` | Compétiteur et instructeur GF Team / Z Team, **membre de l'équipe de France**. A fondé un club dans les Yvelines (78), puis a rejoint la Z Team comme adhérent, puis comme professeur | `[À COMPLÉTER]` |

Hadi, Momen, Ilyes et Mehdi ont reçu leur **ceinture noire en 2018** des mains de **Zakaria Arabe**,
ceinture validée par **Julio Cesar Pereira**, maître de la GF Team.
Les palmarès ci-dessus viennent des bios Instagram (relevées le 6 décembre 2026). Les années de ces
titres ne sont pas indiquées : mets `[année à compléter]` si tu les cites avec une date.

### 3.4 Les champions

- **Seif-Eddine Houmine** ([@seif_bjj](https://www.instagram.com/seif_bjj/)), qui court sous les
  couleurs du **Maroc** :
  - **double champion du monde, ceinture noire adulte** (2024 et 2026)
    `[À CONFIRMER : fédération des titres mondiaux. Sa bio indique IBJJF, Hadi mentionne aussi la CFJJB]` ;
  - **champion d'Europe IBJJF** 2026 ;
  - **champion du Pan IBJJF** (Pan-américain) 2026.
  Les deux titres mondiaux datent de 2024 et 2026 : n'écris **pas** « deux fois de suite ».
- **Camille Mai-Tam Coué** ([@bigcamille](https://www.instagram.com/bigcamille/)), championne dans
  plusieurs fédérations et **membre de l'équipe de France**. D'après ses publications et celles de l'IBJJF :
  - **novembre 2026** : **championne en toutes catégories (Open Class), ceinture noire adulte** à
    l'IBJJF Paris Fall ;
  - **juillet 2026** : **médaille d'or en super-lourds** sur un tournoi IBJJF
    `[À PRÉCISER : nom du tournoi, a priori à Tokyo]` ;
  - **mars 2026** : **championne d'Europe** `[À PRÉCISER : fédération]` ;
  - **novembre 2025** : **championne du monde JJIF** ;
  - **avril 2025** : **médaille d'or au Paris Grand Prix**, avec l'équipe de France.
- Pour chacun : une courte description et le palmarès ci-dessus.

### 3.5 Informations pratiques du club (Instagram @zteambjj)

- Instagram du club : [@zteambjj](https://www.instagram.com/zteambjj/). Liens : linktr.ee/zteamhq.
- **Deux sites d'entraînement** : **Boulogne-Billancourt (92)**, 1674 rue du Vieux Pont de Sèvres
  `[À VÉRIFIER : numéro de rue]`, et **Paris 14ᵉ** (Porte de Châtillon) `[À COMPLÉTER : adresse]`.
  Mets les deux dans le pied de page, dans les données schema.org et sur la carte.
- Les groupes mis en avant par le club : **Girlz** (féminines), **Kidz** (enfants), **Z Pro Team**
  (compétiteurs) et les **clubs affiliés**. Sers-t'en pour présenter les cours.
- Liens Instagram : boutons discrets sur chaque fiche, qui s'ouvrent dans un nouvel onglet.
  **N'intègre pas** de fil Instagram, pour des raisons de poids de page et de cookies.

---

## 4. Design et animations

- **Couleurs** : garde l'identité de la Z Team (logo et couleurs de base), mais modernise les teintes :
  noirs profonds, un accent plus net, des gris chauds. Contraste au moins WCAG AA.
- **Typographie** : une police de titres qui a du caractère et une police de texte sobre.
  Deux polices au maximum, chargées en `font-display: swap`.
- **Structure** : tu as le droit de surprendre, avec une mise en page éditoriale, une grille de type
  bento, des écrans partagés, des sections qui restent fixes pendant qu'on fait défiler l'histoire,
  ou un défilement des champions. **Mais la lisibilité passe en premier** : un visiteur doit
  comprendre le club en 30 secondes.
- **Photos** : apparition au défilement (révélation par masque ou `clip-path`, léger zoom, parallaxe
  discrète), en formats WebP et AVIF, en tailles adaptées à l'écran, chargées en différé (`lazy`).
  Aucun décalage de mise en page au chargement.
- **Mouvement** : animations courtes, fluides (60 images par seconde), seulement sur `transform` et
  `opacity`. Respecte toujours `prefers-reduced-motion`.
- Teste sur **mobile d'abord**, puis en 390, 768 et 1440 px de large.

---

## 5. Vidéos de combat en noir et blanc (héros et fonds de section)

Hadi va fournir un lien YouTube. Pour l'instant : `YOUTUBE_URL = [À FOURNIR par Hadi]`.

1. **Choisir les passages** : utilise le skill **Watch** sur la vidéo pour repérer **3 à 4 passages
   de 4 à 8 secondes** : projections, renversements, passages de garde, soumissions nettes.
   Note les horodatages dans le rapport.
2. **Droits d'usage, à respecter.** Télécharger et réutiliser des extraits d'une vidéo YouTube n'est
   autorisé que si la vidéo appartient au club, ou si son auteur a donné son accord. Le fichier
   `video/DROITS.txt` décide :
   - **Mode A**, si ce fichier contient `AUTORISE=oui` : télécharge avec `yt-dlp`, découpe avec
     `ffmpeg`, puis convertis en noir et blanc (`-vf "hue=s=0"`). Supprime le son. Exporte en 720p,
     en MP4 (H.264) et en WebM, moins de 3 Mo par clip, avec une image d'affiche (poster) et une
     boucle propre. Fichiers dans `video/`.
   - **Mode B**, par défaut si le fichier est absent : n'héberge rien. Mets une **image d'affiche en
     noir et blanc** et intègre la vidéo depuis `youtube-nocookie.com`, avec début et fin des
     passages, sans son, sans contrôles, et le filtre CSS `grayscale(1)`. La vidéo YouTube ne se
     charge **qu'après le consentement aux cookies ou un clic**, pour respecter la CNIL.
3. Crée le script `scripts/preparer-clips.sh URL "00:01:10-00:01:16" "…"`, qui refait l'étape du
   mode A, pour qu'Hadi puisse changer de vidéo plus tard.
4. Dans le site : vidéo en `muted`, `playsinline`, `loop`, mise en pause quand elle sort de l'écran,
   et image d'affiche seule si `prefers-reduced-motion` est activé ou si la connexion est lente.
   Garde le texte lisible avec un voile sombre de 40 à 60 %.
5. Facultatif : si ça apporte vraiment quelque chose, une courte vidéo de présentation des champions
   avec HyperFrames. Sinon, passe.

---

## 6. Qualité, tests et amélioration continue

Mets en place, puis fais passer :
- **Tests Playwright** (`tests/`) : navigation entre toutes les pages ; aucun lien cassé ; présence
  des liens HelloAsso sur `/tarifs` ; aucune erreur dans la console ; captures en 390, 768 et 1440 px ;
  un test avec les animations réduites.
- **Performance** : image principale du héros affichée en moins de 2,5 s (LCP), aucun décalage de
  mise en page (CLS proche de 0), page d'accueil de moins de 5 Mo vidéo comprise.
- **Accessibilité** : textes alternatifs, titres dans le bon ordre, contraste, navigation au clavier,
  focus visible.
- **Référencement** : `title` et `meta description` pour chaque page, balises Open Graph (image de
  partage), données structurées schema.org de type `SportsClub` (adresse, horaires), `sitemap.xml`,
  `robots.txt`.
- **Un script unique** `npm run check`, ou `scripts/check.sh` si le projet n'utilise pas npm, qui
  lance tous ces contrôles.
- **GitHub Actions** : un workflow `.github/workflows/check.yml` qui lance ces contrôles à chaque
  push et pull request. **Aucune étape de déploiement.**
- **Amélioration continue** : `docs/AMELIORATION-CONTINUE.md`, avec la liste des contrôles avant
  chaque mise en ligne et les idées d'amélioration classées par impact.

Fais la boucle **construire → tester → corriger** jusqu'à ce que tout passe (3 tours au maximum),
puis termine par un passage `audit` et `polish` d'Impeccable et `/review-animations` d'Emil.

---

