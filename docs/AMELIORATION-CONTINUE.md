# Amélioration continue du site ZTEAM

## Avant la mise en ligne

- Vérifier les prix et les formules actives pour la saison. Depuis Tarifs, ouvrir HelloAsso et contrôler qu’il s’agit de l’association et de la saison attendues.
- Confirmer les horaires et les adresses des deux dojos. Vérifier les informations du pied de page, la carte, le planning et les données structurées.
- Lancer `npm run check` sur la version qui sera livrée. Rejouer la simulation locale du retour arrière avec `bash tests/chaine.sh` lorsque la chaîne de livraison change.
- Produire les captures en 390, 768 et 1440 px avec `node tests/run.mjs --captures`, puis les examiner dans `rapports/captures/`. Parcourir le menu, les liens d’inscription, les filtres du planning et les questions fréquentes au clavier. Vérifier le focus visible et le rendu avec mouvement réduit.
- Vérifier les droits des médias ajoutés. Mesurer la page d’accueil sur mobile et connexion ralentie. Viser un LCP inférieur à 2,5 s, un CLS proche de zéro et moins de 5 Mo transférés, vidéo comprise.
- Vérifier les titres, descriptions et images de partage des cinq pages, le sitemap et le balisage du club. Rejouer les liens au chemin racine et sous `/Zteam/`.
- Faire relire la version assemblée. Dans la chaîne existante, attendre la réussite des contrôles requis `tests` et `securite` et le verdict « Prêt » avant toute fusion.
- Après publication par le responsable, vérifier `version.txt` sur chaque cible. Lancer `BASE_URL=https://zteambjj.com/ SMOKE=1 node tests/run.mjs` sur le domaine public et le même contrôle sur GitHub Pages avec le préfixe `/Zteam/`.

## Retour arrière

1. Relever la version servie sur chaque cible avant la livraison. Conserver le tag et l’exécution GitHub Actions correspondante pour retrouver l’archive vérifiée.
2. Si la vérification GitHub Pages échoue, suivre le job `retour-arriere` de `cd.yml`. Il reprend la version servie avant la mise en ligne. Contrôler le tag dans `version.txt` et relancer les tests de fumée sur GitHub Pages.
3. Si l’automatisme échoue ou si l’incident est constaté plus tard, transmettre au responsable de publication le tag vérifié à restaurer. Le responsable peut relancer « Livraison et déploiement continus » avec ce tag, selon la procédure du [guide du dépôt](../LISEZMOI.md).
4. Vérifier OVH séparément. Si OVH sert la version défectueuse, le responsable utilise le workflow SFTP existant et sélectionne l’archive du tag vérifié. Contrôler de nouveau `version.txt` et les tests de fumée sur OVH.
5. Consigner la cause, la version rétablie et les résultats des contrôles dans le suivi d’incident. En cas d’archive manquante, suivre la section « Sauvegardes et restauration » du guide du dépôt.

## Améliorations par impact

| Impact | Suite |
| --- | --- |
| Élevé | Confirmer les modalités d’adhésion et les coordonnées des dojos à chaque changement de saison. |
| Élevé | Mesurer LCP, CLS et poids transféré sur un téléphone moyen de gamme avant et après chaque mise à jour des médias de l’accueil. |
| Moyen | Compléter les parcours et palmarès avec les données validées par le club. |
| Moyen | Réutiliser les variantes AVIF et WebP sur la galerie du club, avec dimensions réservées et chargement différé. |
| Faible | Revoir les titres et descriptions après indexation des pages dédiées. |
