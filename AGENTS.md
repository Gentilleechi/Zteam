# Règles communes Claude Code + Codex — site ZTEAM

- Lire `CLAUDE.md` (règles absolues du projet) et `TASKS.md` (qui possède quel fichier) avant toute modification.
- Ne modifier que les fichiers de son lot. Besoin ailleurs → `DEMANDES-CODEX.md`.
- N'inventer aucun fait : noms, dates, palmarès, prix, liens viennent de `CAHIER-DES-CHARGES.md` ou du site actuel.
  Information manquante → la phrase est reformulée sans elle, et le point va dans le rapport (`RAPPORT.md`).
  **Jamais** de crochets ni de mention « À COMPLÉTER / À VÉRIFIER / À PRÉCISER / À CONFIRMER » sur le site :
  `bash tests/mentions.sh` (dans `npm run check` et la CI) bloque toute publication qui en contient.
- Français, ton chaleureux, fier et sobre ; phrases courtes ; pas de tics d'écriture IA.
- HTML statique, chemins relatifs, aucun gestionnaire `on*=` ni `javascript:`, aucun secret.
- Animations : `transform`/`opacity` seulement, `prefers-reduced-motion` respecté.
- Jamais de `git push --force`, jamais de push sur `main`, aucune fusion ni déploiement par Codex.
- Tests : `node tests/run.mjs` doit passer avant de proposer une fusion.
