# Photos de l’accueil V2

Les chemins partent de la racine du site. Pour chaque base, ajouter la largeur indiquée et l’extension `.avif` ou `.webp`. Par exemple, `assets/img/opt/zteam-2-v2-480.avif` et `assets/img/opt/zteam-2-v2-480.webp`. Servir l’AVIF dans le `<source>` et utiliser le WebP en repli.

| Bloc | Photo et base du chemin | Largeurs (px) | Texte alternatif proposé |
|---|---|---|---|
| `#accueil` | Imagerie d’ouverture existante | Variantes déjà en place | `alt=""` si l’image accompagne le titre |
| `#jjb` | Travail au sol en kimono · `assets/img/opt/zteam-2-v2-` | 480, 720, 960 | Deux pratiquants en kimono travaillent une position au sol. |
| `#histoire` | Le geste du professeur · `assets/img/opt/zteam-5-v2-` | 480, 720, 960 | Un professeur en kimono noir montre un geste. |
| `#planning` | Le planning occupe toute la largeur. |  |  |
| `#professeurs` | Mehdi Allaoui · `assets/img/opt/mehdi-v2-` | 480, 720, 960 | Mehdi Allaoui ajuste son kimono. |
| `#professeurs` | Ilyes Barafane · `assets/img/opt/ilyes-v2-` | 480, 720, 960 | Ilyes Barafane tient sa médaille. |
| `#professeurs` | Momen Ferrah · `assets/img/opt/momen-v2-` | 480, 720, 960 | Momen Ferrah, à genoux sur le tatami, ajuste sa ceinture. |
| `#professeurs` | Hadi · `assets/img/opt/hadi-v2-` | 480, 720, 960 | Hadi en kimono blanc et ceinture noire. |
| `#professeurs` | Laurie · `assets/img/opt/laurie-v2-` | 480, 720, 960 | Laurie sourit en kimono noir. |
| `#professeurs` | Basile Nonote · `assets/img/opt/basil-v2-` | 480, 720, 960, 1440 | Basile Nonote en kimono noir. |
| `#champions` | Seif-Eddine Houmine · `assets/img/opt/seif-v2-` | 480, 720, 960 | Seif-Eddine Houmine, médaille au cou et bouquet à la main. |
| `#champions` | Camille Mai-Tam Coué · `assets/img/opt/camille-v2-` | 480, 720, 960 | Camille Mai-Tam Coué présente sa médaille. |
| `#tarifs` | Accès direct aux formules et à l’inscription. |  |  |
| Pied de page | Logo existant · `media/logo.png` |  | `alt=""` lorsqu’il précède le nom ZTEAM dans le lien |

Dans les cartes, utiliser `alt=""` si le nom du profil figure déjà dans le même lien et que la pose n’apporte pas d’information. Les photos du dojo portent le crédit de Clément Adou.

## Fonds de section

La source locale `assets/video/source.mp4` dure 6 secondes. Elle montre un samouraï dans un dojo, suivi d’un mouvement de sabre. Elle ne contient ni projection ni contrôle au sol. Aucun extrait de combat n’a donc pu être livré.

- `#jjb` peut utiliser la photo de travail en kimono du tableau en attendant une séquence de contrôle au sol.
- `#champions` peut garder ses portraits en attendant une séquence de projection. Une vidéo utilisée comme fond reste décorative et s’affiche avec un poster statique lorsque le mouvement est réduit.
