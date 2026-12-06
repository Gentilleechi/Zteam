# Règles communes Claude Code + Codex — site ZTEAM

- Lire `CLAUDE.md` (règles absolues du projet) et `TASKS.md` (qui possède quel fichier) avant toute modification.
- Ne modifier que les fichiers de son lot. Besoin ailleurs → `DEMANDES-CODEX.md`.
- N'inventer aucun fait : noms, dates, palmarès, prix, liens viennent de `CAHIER-DES-CHARGES.md` ou du site actuel.
  Information manquante → `[À COMPLÉTER : …]` (classe `todo`) et ligne dans le rapport.
- Français, ton chaleureux, fier et sobre ; phrases courtes ; pas de tics d'écriture IA.
- HTML statique, chemins relatifs, aucun gestionnaire `on*=` ni `javascript:`, aucun secret.
- Animations : `transform`/`opacity` seulement, `prefers-reduced-motion` respecté.
- Jamais de `git push --force`, jamais de push sur `main`, aucune fusion ni déploiement par Codex.
- Tests : `node tests/run.mjs` doit passer avant de proposer une fusion.
