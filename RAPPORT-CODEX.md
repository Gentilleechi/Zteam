# Rapport Codex — pages de détail et qualité ZTEAM

## Réalisé

- **Professeurs** présente six fiches. Les cinq ceintures noires confirmées sont regroupées. Laurie conserve son portrait, le créneau du dimanche de 17 h à 18 h 30 et ses quatre photos de pratique. Le portrait collectif de l’équipe féminine figure sur la page.
- **Champions** présente Seif-Eddine Houmine et Camille Mai-Tam Coué, leurs résultats datés et leurs comptes Instagram.
- **Tarifs** reprend les 13 offres de `origin/main:index.html`, dont six cotisations annuelles bientôt ouvertes et sept offres accessibles via l’URL HelloAsso officielle. La première séance et les quatre questions fréquentes sont disponibles en HTML.
- Les **84 variantes AVIF et WebP** couvrent 18 sources publiques. Le dossier généré pèse 4 792 517 octets. Les cibles sont 480, 960 et 1 600 px, plafonnées à la largeur originale et dédupliquées. Les photos d’équipe et les originaux de la galerie proviennent de `media/`. Les portraits référencent les variantes redimensionnées.
- Le **script vidéo** vérifie l’accord écrit avant le téléchargement, puis prépare des clips muets en noir et blanc et leurs affiches en mode A. La branche est en mode B faute de source et de droits documentés. Vérification syntaxique et garde de téléchargement testées.
- Le **sitemap** couvre les cinq pages du parcours principal. Le fichier `robots.txt` le référence et le JSON-LD `SportsClub` décrit les deux dojos. Le schéma décrit les jours de cours et renvoie au planning de Boulogne. La mise en ligne du balisage passe par l’intégration dans l’accueil. [Type SportsClub](https://schema.org/SportsClub)
- La **suite Chrome/CDP** utilise le site construit, accepte une URL de site et fournit un mode fumée et des captures à trois largeurs. Le guide décrit les contrôles de mise en ligne et le retour arrière.

## Déplacements depuis l’ancien accueil

| Ancien contenu | Destination prévue par `TASKS.md` |
| --- | --- |
| Accueil | Bloc `#accueil` |
| Club et tatami | Aperçu `#histoire` et page Club |
| Cours, disciplines et Pro Team | Page Club, avec aperçu dans le planning |
| Première séance | Page Tarifs, `#premiere` (livré) |
| FAQ | Page Tarifs, `#faq` (livré) |
| Équipe et cours féminin de Laurie | Aperçu `#professeurs`, page Professeurs (livrée), groupes de cours page Club |
| Champions de la section Équipe | Aperçu `#champions` et page Champions (livrée) |
| Planning | Bloc `#planning` |
| Tarifs | Aperçu `#tarifs` et page Tarifs (livrée) |
| Galerie et bandeau | Page Club |
| Contact et réseaux | Pied de page commun |

## Hypothèses et informations à compléter

- **Basil** est l’orthographe publiée actuellement. Le cahier écrit « Basile ». Les ceintures noires de même grade certain sont présentées dans l’ordre du cahier, puis Laurie, puis Basil dont le grade reste à compléter.
- **Hadi, Momen, Ilyes, Mehdi et Laurie** ont un degré de ceinture noire à préciser. Les résultats de Momen sont repris sans date, les dates n’étant pas indiquées dans le cahier.
- Pour **Basil**, compléter le grade et l’année de début du JJB. Pour **Laurie**, compléter l’année de début du JJB, le parcours et le compte Instagram.
- Pour **Seif**, confirmer la fédération des titres mondiaux de 2024 et 2026. Pour **Camille**, compléter le nom du tournoi IBJJF de juillet 2026 et la fédération du titre européen de mars 2026.
- Pour les **dojos**, vérifier le numéro de rue de Boulogne et compléter l’adresse détaillée et les horaires à Paris. Le schéma reprend l’adresse de Boulogne telle qu’affichée sur l’ancien site. Les heures d’ouverture des lieux restent à confirmer.
- Pour la **vidéo**, renseigner le lien source et documenter l’accord d’utilisation. Les horodatages et l’affiche de la future vidéo restent à définir à partir de cette source.
- L’intégration du schéma, les métadonnées et les transitions du socle commun sont détaillées dans [DEMANDES-CODEX.md](DEMANDES-CODEX.md).

## Vérifications

| Contrôle | Résultat |
| --- | --- |
| `npm run check` et suite Chrome/CDP avec captures | 127 réussites sur 138. Les 11 échecs concernent l’ancien accueil encore présent sur la branche. Ils couvrent le contrat des sept sections, quatre liens de navigation depuis l’accueil et son affiche en mode mouvement réduit. Le contrôle doit être rejoué sur les lots assemblés. |
| `SMOKE=1 node tests/run.mjs` | 60 sur 60, aux deux bases locales. |
| `BASE_URL` vers une construction locale servie sous `/Zteam/`, avec `SMOKE=1` | 22 sur 22. |
| Suite complète sur un accueil témoin temporaire conforme à `TASKS.md` | 100 sur 100 via `BASE_URL`. Ce test valide la suite avec le contrat fourni. Les mesures de LCP et de CLS définitives restent à relever sur l’accueil du lot Claude après assemblage. |
| Playwright MCP sur les trois pages détaillées construites sous `/Zteam/` | Neuf rendus validés en 390, 768 et 1440 px. Aucun débordement ni erreur console. Les treize photos des pages se chargent. Ouverture de la FAQ au clavier et rendu avec mouvement réduit vérifiés. |
| `bash tests/securite.sh` et `bash tests/chaine.sh` | Réussis. La politique de contenu est injectée et contrôlée sur les cinq pages construites. |
| Scripts médias | Syntaxe Bash valide, tailles réelles et paires AVIF/WebP vérifiées, garde d’autorisation vérifiée sans téléchargement. |

Les quinze captures Chrome locales sont dans `rapports/captures/`. Les captures et les rapports d’exécution générés sont ignorés par Git.

La revue Impeccable a resserré les en-têtes et limité la largeur des listes après examen des captures. Les séparateurs horizontaux servent à distinguer les lignes de résultats et de tarifs. Le texte de 9 px repéré dans le gabarit commun relève du lot Claude. La revue des animations a vérifié la révélation des photos par `transform` et `opacity`, sa durée de 280 ms et l’affichage statique sous `prefers-reduced-motion`.

Deux sous-agents standard ont pris en charge les pages et les tests. La revue, les médias, le référencement et l’intégration du lot ont été réalisés dans la branche `codex/pages-qualite`.

## V2

### Textes et intégration

| Page | Travaux |
| --- | --- |
| Accueil | Textes au vouvoiement dans [contenus/accueil.md](contenus/accueil.md), dans l’ordre des sept blocs. Le [plan des photos](contenus/photos-accueil.md) donne les variantes, les textes alternatifs et les emplacements des futurs fonds vidéo. L’intégration à l’accueil relève du lot Claude. |
| Club | Récit du grappling à la GF Team, lien de Hakim, hommage à Julio Cesar Pereira, explications des pratiques et liens vers le planning ou l’essai. Photos optimisées pour le récit, les cours, les deux vignettes vidéo et la galerie de Clément Adou. Le cours enfants utilise une photo du professeur. |
| Professeurs | Mehdi ouvre la page avec le portrait le plus grand et le parcours le plus développé. L’ordre, les degrés et les fonctions suivent le brief V2. Momen garde son palmarès, Laurie son créneau Girlz et Basile sa fiche à Paris 14ᵉ. Six portraits, un portrait collectif et une photo d’entraînement de Laurie. Trois poses de compétition ont été retirées de la galerie pour garder la photo de pratique sur sa fiche. |
| Champions | Présentation des deux compétiteurs avec leurs résultats datés, un portrait chacun et des liens vers l’entraînement. Les années 2024 et 2026 figurent sur la fiche de Seif. |
| Tarifs | Informations d’essai, modalités d’inscription et FAQ réécrites. Les 13 offres, les mensualités et les liens HelloAsso existants ont été conservés. |

Les quatre descriptions de page et leurs équivalents Open Graph ont été réécrits. Les textes ont été relus avec le skill `humanizer`. Les adresses, le gabarit commun et les ancres existantes ont été conservés.

### Photos

100 exports issus de 17 sources locales, pour 3 892 974 octets au total. Portraits en 4:5, scènes de pratique en 3:2 et vignettes des reels au cadrage vertical d’origine. Noir et blanc, léger contraste et légère netteté, sans agrandissement. La plus lourde des nouvelles variantes est `zteam-1-v2-960.webp` (186 800 octets).

Les sorties sont dans `assets/img/opt/`. Chaque couple donne le poids en octets, dans l’ordre AVIF / WebP.

| Source | Sorties | Largeur et poids AVIF / WebP (o) |
|---|---|---|
| `assets/instagram/Mehdi PRof1.png` | `mehdi-v2-<largeur>.avif/.webp` | 480 px : 16 404 / 30 238, 720 px : 26 460 / 54 614, 960 px : 35 061 / 77 734 |
| `assets/instagram/Ilyes Prof3.png` | `ilyes-v2-<largeur>.avif/.webp` | 480 px : 10 974 / 20 410, 720 px : 15 348 / 31 652, 960 px : 19 655 / 42 028 |
| `assets/instagram/Momen Prof4.png` | `momen-v2-<largeur>.avif/.webp` | 480 px : 12 542 / 22 988, 720 px : 17 486 / 35 706, 960 px : 22 106 / 50 180 |
| `assets/instagram/Hadi Prof5.png` | `hadi-v2-<largeur>.avif/.webp` | 480 px : 11 675 / 23 338, 720 px : 16 231 / 37 910, 960 px : 20 459 / 55 398 |
| `assets/instagram/3Laurie Prof Fille.jpeg` | `laurie-v2-<largeur>.avif/.webp` | 480 px : 6 528 / 13 196, 720 px : 9 544 / 22 578, 960 px : 12 356 / 34 654 |
| `assets/instagram/Basil PRof2.png` | `basil-v2-<largeur>.avif/.webp` | 480 px : 9 345 / 16 198, 720 px : 14 796 / 27 098, 960 px : 19 527 / 38 560, 1440 px : 27 965 / 62 170 |
| `assets/instagram/Seif Champion du monde.png` | `seif-v2-<largeur>.avif/.webp` | 480 px : 22 562 / 36 952, 720 px : 33 035 / 58 284, 960 px : 40 505 / 77 472 |
| `assets/instagram/Camilles.png` | `camille-v2-<largeur>.avif/.webp` | 480 px : 18 455 / 39 296, 720 px : 26 848 / 61 436, 960 px : 33 986 / 82 272 |
| `assets/instagram/Filles.png` | `filles-v2-<largeur>.avif/.webp` | 480 px : 13 541 / 20 412, 720 px : 21 370 / 35 288, 960 px : 28 046 / 49 986, 1440 px : 38 665 / 77 838 |
| `assets/instagram/4Laurie Prof Fille.jpeg` | `laurie-entrainement-v2-<largeur>.avif/.webp` | 480 px : 4 262 / 8 260, 720 px : 7 499 / 18 392, 960 px : 11 486 / 41 958, 1440 px : 30 388 / 175 014 |
| `media/zteam-1.webp` | `zteam-1-v2-<largeur>.avif/.webp` | 480 px : 16 558 / 36 450, 720 px : 34 265 / 94 032, 960 px : 65 291 / 186 800 |
| `media/zteam-2.webp` | `zteam-2-v2-<largeur>.avif/.webp` | 480 px : 10 184 / 21 678, 720 px : 20 532 / 52 692, 960 px : 39 070 / 103 538 |
| `media/zteam-4.webp` | `zteam-4-v2-<largeur>.avif/.webp` | 480 px : 9 107 / 25 292, 720 px : 26 948 / 68 536, 960 px : 61 705 / 135 388 |
| `media/zteam-5.webp` | `zteam-5-v2-<largeur>.avif/.webp` | 480 px : 13 135 / 30 428, 720 px : 24 194 / 77 520, 960 px : 44 894 / 151 964 |
| `media/zteam-6.webp` | `zteam-6-v2-<largeur>.avif/.webp` | 480 px : 10 108 / 29 744, 720 px : 31 217 / 78 594, 960 px : 70 013 / 152 388 |
| `media/reel-proteam.webp` | `reel-proteam-v2-<largeur>.avif/.webp` | 361 px : 1 745 / 2 656 |
| `media/reel-combat.webp` | `reel-combat-v2-<largeur>.avif/.webp` | 360 px : 10 146 / 21 542 |

### Vidéo et points en suspens

- `assets/video/source.mp4` (00:00–00:06, 4 123 169 octets) contient un plan de samouraï et un mouvement de sabre. La vérification visuelle avec `watch` en local n’a relevé ni projection ni contrôle au sol. Aucun extrait ni poster livré. Le plan de l’accueil indique les fonds prévus pour une source de combat locale autorisée.
- Parmi les fichiers locaux, seule la scène d’entraînement de Laurie a pu être reliée à l’un des huit profils avec assez de certitude pour servir de photo de pratique. Les sept autres fiches s’appuient chacune sur leur portrait.
- Deux images encore référencées dans le bloc Histoire de l’accueil dépassent 250 Ko. Le repli `media/zteam-5.webp` pèse 424 752 octets et la variante `zteam-5-1267.webp` 281 500 octets. Les remplacements sont documentés dans [DEMANDES-CODEX.md](DEMANDES-CODEX.md).
- Les textes omettent les années des titres de Momen, la fédération des titres mondiaux de Seif, le nom du tournoi IBJJF de juillet 2026 et la fédération du titre européen de Camille en mars 2026. Aucune année de début n’a été ajoutée pour Laurie ni pour Basile.

### Contrôles et suivi

- `bash tests/mentions.sh` passe. `npm run check` passe avec 138 tests sur 138 et le contrôle de sécurité. Dans le bac à sable, la suite s’arrêtait à l’exécution. Elle a réussi hors du bac à sable avec son serveur local et Chrome.
- Playwright MCP, site construit sous `/Zteam/` à 390, 768 et 1440 px, avec mouvement réduit. Les quatre pages sont accessibles, les 22 images du contenu se chargent à chaque largeur, sans débordement horizontal ni erreur JavaScript. L’examen du cadrage a conduit à remonter celui de la vignette du cours enfants.
- L’inventaire des références HTML confirme que les 100 nouvelles variantes sont utilisées et que les images référencées par les quatre pages de détail se situent sous le seuil de 250 Ko.
- Codex a piloté le lot, rédigé et intégré les pages, puis vérifié le rendu. Un sous-agent standard a préparé les médias et contrôlé la source vidéo. Temps exact et nombre de tokens non mesurés.
- Commits du lot sur `codex/textes-v2` · `f84ae3f` (textes), `fff2155` (photos et plan de reprise). Aucun push, aucune fusion, aucune PR.

## Sprint 03

### Galion

La source locale `assets/video/officielle-galion.mp4` pèse 7 959 668 octets avec sa piste audio.

| Fichier dans `video/` | Dimensions | Poids (octets) | Cible (octets) |
| --- | --- | ---: | ---: |
| `galion-1344.mp4` | 1344 × 768 | 1 426 575 | 1 600 000 |
| `galion-mobile.mp4` | 432 × 768 | 728 258 | 900 000 |
| `galion-poster.webp` | 1344 × 768 | 41 422 | 80 000 |
| `galion-poster-mobile.webp` | 432 × 768 | 18 024 | 80 000 |
| `galion-fin.webp` | 1344 × 768 | 31 562 | 120 000 |

`ffprobe` confirme 8,000 s à 24 i/s, 192 images, H.264 High, yuv420p et une seule piste vidéo par MP4. L’atome `moov` est à l’octet 32, avant `mdat` à 2 265 et 3 009 respectivement. Le plein format passe à CRF 26 pour tenir le budget. Le portrait reste à CRF 24. Les extractions comparées de 0 à 7,6 s montrent le samouraï et le galion centrés dans le cadre mobile. Les deux affiches d’ouverture reprennent la première image. L’affiche de transition montre le galion vers 7,3 s, avant le fondu.

### Photos et fiches

- Le dossier contient **21 photos** (4 194 118 octets) et deux relevés de sources. Le lot annonçait 22 photos. Les 21 ont été conservées. Les deux Ilyes partagent une URL mais montrent un portrait avec médaille et un combat au sol. Leur distance ImageMagick PHASH est de 55,3913. La comparaison dHash des 210 paires n’a signalé aucun doublon évident.
- Les 76 variantes sous `assets/img/opt/s3-*` pèsent 2 765 089 octets au total, dont 926 917 en AVIF et 1 838 172 en WebP. En prenant seulement le plus grand palier de chaque photo, l’ensemble pèse 648 875 octets en AVIF ou 1 348 534 en WebP. La variante la plus lourde est `s3-basile-combat-2026-960.webp` (137 574 octets pour une cible de 220 000).
- Le pipeline `scripts/medias-s03.sh` applique les paliers 480, 960 et 1 600 px jusqu’à la largeur orientée de chaque source. Il corrige l’orientation, supprime les métadonnées et applique le même gamma léger à l’ensemble. Le visuel « Championnat de France » est déjà en noir et blanc dans la source. Le WebP est encodé par ImageMagick et l’AVIF par FFmpeg/libaom, car ImageMagick n’a pas de délégué AVIF sur cette machine. Pour le H.264, `FFMPEG` a pointé vers le FFmpeg avec libx264 fourni par le runtime Flatpak local.
- Les [fiches Markdown](contenus/medias-s03.md) et leur [version JSON](contenus/medias-s03.json) recensent 26 médias et les 81 fichiers livrés. Sept photos fournies directement par Hadi n’ont pas d’URL d’origine. Pour Hadi 23 et 24, l’association vient du nom de fichier et sa position dans le groupe reste incertaine. Les trois grands textes incrustés sont signalés. Aucun téléchargement Instagram et aucun traitement des deux reels du relevé. L’autorisation et sa réserve sur les droits de réutilisation sont reprises dans les fiches.

### Tatami et contrôles

- Les images à 0, 1 et 2 s de `git show 1d313a4:video/samurai.mp4` montrent les mêmes lanternes, shoji et plancher que `video/dojo-1920.webp` et le cadrage de `dojo-mobile.webp`. Les vidéos de `5f10385` et `426912d` montrent aussi ce décor. `video/tatami.webp` en est une version floutée. Le commit `8641db4` est absent du dépôt local. La recherche dans l’historique disponible n’a révélé aucune ressource « Son Goku ».
- `bash tests/mentions.sh` passe. `node tests/run.mjs` passe avec 139 contrôles sur 139 dans une copie temporaire avec les médias livrés. Le premier lancement depuis le dépôt a rencontré une restriction `spawnSync bash EPERM` et a actualisé le journal de test ignoré par Git. Playwright a décodé les 79 images et lu les deux vidéos sur une page temporaire locale.
- Codex a préparé le pipeline, encodé et vérifié les médias. Deux sous-agents standard ont produit les fiches et contrôlé le tatami. Le cadrage a suivi `chef-de-projet` et le volet médias d’`ameliorer-site`. Le contrôle du tatami a utilisé `watch` en local.
