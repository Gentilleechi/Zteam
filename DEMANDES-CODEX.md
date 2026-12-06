# Points à intégrer dans le lot Claude

- Intégrer `seo/schema-club.json` dans l’accueil sous forme de JSON-LD inline, à la place du balisage de l’ancien accueil. Le script de construction ne publie pas le dossier `seo/`. Le numéro de rue de Boulogne reste à vérifier et l’adresse du dojo de Paris reste à compléter.
- Rejouer `npm run check` sur les deux lots assemblés. Le contrôle de l’accueil attend les sept sections et les liens convenus dans `TASKS.md`, ainsi que `#week` et les filtres initialisés par `assets/js/planning.js`.
- Lors de la revue du CSS partagé, contrôler les transitions de `.btn`, `.nav a` et `.reveal-mask` au regard de la règle du projet qui limite les propriétés animées à `transform` et `opacity`. Sur les pages Codex, les portraits réutilisent uniquement `.reveal`.
- Dans le gabarit, renseigner l’URL publique absolue de l’image Open Graph. Ajuster la description de Professeurs pour inclure Basil, dont le grade reste à confirmer, et celle de Champions pour citer Seif-Eddine Houmine et Camille Mai-Tam Coué.
- Lors de la revue visuelle du gabarit, vérifier la lisibilité des petits textes d’en-tête et de pied de page. Le contrôle Impeccable a relevé des mentions à 9 px.

## Reprise V2 de l’accueil

- Intégrer les textes de `contenus/accueil.md` et les images de `contenus/photos-accueil.md`. Dans le bloc Histoire, remplacer la variante WebP `assets/img/opt/zteam-5-1267.webp` (281 500 octets) et le repli `media/zteam-5.webp` (424 752 octets) par les variantes `zteam-5-v2` et corriger les dimensions intrinsèques au ratio 4:5.
- Pour les fonds de section, livrer une source locale autorisée avec des passages de jiu-jitsu exploitables, notamment une projection et un contrôle au sol. La source actuelle dure six secondes et montre un samouraï.
