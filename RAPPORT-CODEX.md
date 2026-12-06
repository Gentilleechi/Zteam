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
