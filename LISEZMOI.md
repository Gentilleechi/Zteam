# Agents ZTEAM — installation sur ton PC Fedora

> Déjà installé dans `~/zteambjj` le 3 décembre 2026 (étapes 1 et 2 faites). Il reste les étapes 3 à 5.

## 1. Copier le pack dans le dossier du site
Décompresse l'archive **à la racine du dossier de ton site** (là où se trouve `index.html`).
Si tu as déjà un `CLAUDE.md`, fusionne les deux à la main.

```bash
cd ~/zteambjj                      # adapte le chemin
unzip ~/Téléchargements/zteam-agents.zip -d .
chmod +x scripts/autopilote.sh
git init 2>/dev/null; git add -A; git commit -m "Ajout des agents ZTEAM"
```

## 2. Runway
Déjà branché : le connecteur **Runway** de claude.ai (outils `mcp__claude_ai_Runway__*`) est autorisé sans confirmation
dans `~/.claude/settings.json`. Rien à installer.
**Important** : ton compte Runway est sur l'offre gratuite, qui ne permet pas de générer ni d'éditer de la vidéo.
Sans offre payante, l'agent vidéo travaille avec ta vidéo actuelle (découpe et encodage) et l'indique dans le rapport.

## 3. Déposer les éléments
- Ta vidéo actuelle : `assets/video/source.mp4`
- Les photos Instagram : `assets/instagram/` (voir le README de ce dossier)
- Tes demandes et infos à jour : `BRIEF.md`

## 4. Lancer
- **À la main** : ouvre Claude Code dans le dossier et tape `/ameliorer-site`.
- **Tout seul, chaque dimanche à 20 h** :
  ```bash
  mkdir -p ~/.config/systemd/user
  cp scripts/systemd/zteam-agents.* ~/.config/systemd/user/
  # corrige le chemin dans zteam-agents.service si ton site n'est pas dans ~/zteambjj
  systemctl --user daemon-reload
  systemctl --user enable --now zteam-agents.timer
  ```
  Le PC doit être allumé et ta session ouverte (sinon : `loginctl enable-linger $USER`).

## 5. Relire et publier
Chaque cycle crée une branche `agents/AAAA-MM-JJ` et un rapport dans `rapports/`. Rien n'est mis en ligne.
```bash
git checkout agents/2026-12-07     # la date du cycle
python3 -m http.server 8080        # puis ouvre http://localhost:8080
git checkout main && git merge agents/2026-12-07   # si tu valides
```
Puis publie comme d'habitude sur ton hébergement.

## Intégrer la boucle samouraï à la main (sans attendre les agents)
Dans `index.html`, juste après `<body>` :
```html
<link rel="stylesheet" href="css/samurai-scroll.css">
<div class="samurai-stage"
     data-video-src="assets/video/source.mp4"
     data-cut-time="2.4" data-loop-start="3.0"></div>
```
Ajoute `data-samurai-section` sur chaque `<section>`, et avant `</body>` :
```html
<script src="js/samurai-scroll.js"></script>
```
Règle `data-cut-time` (seconde où la lame finit la coupe) et `data-loop-start` (début de la partie jiujitsu).
Une démo est dans `demo/index.html`.

## 6. GitHub et chaîne autonome (CI/CD)
Dépôt : https://github.com/Gentilleechi/Zteam · Site : https://gentilleechi.github.io/Zteam/

**Déjà en place** : `gh` connecté (droits `repo` + `workflow`), GitHub Pages en mode « GitHub Actions »,
`main` protégée (pull request + contrôles `tests` et `securite` obligatoires, pas de force push), fusion automatique activée.

**Comment ça tourne tout seul**
1. Mercredi et dimanche à 20 h 07, `scripts/autopilote.sh` (minuteur systemd) lance `/pipeline`, `/ameliorer-site`, `/publier-site`.
2. Les agents travaillent sur une branche, testent, contrôlent, ouvrent une PR en fusion automatique.
3. Tests et sécurité verts → fusion → `cd.yml` crée la version (ceinture), met en ligne, vérifie, revient en arrière si besoin.
4. Chaque matin, `surveillance.yml` vérifie le site et ouvre une issue en cas de problème ; le prochain `/pipeline` la traite.

**Tes commandes utiles**
| Pour… | Commande |
|---|---|
| Voir l'état de tout | `/pipeline` dans Claude Code ouvert dans `~/zteambjj` |
| Lancer un cycle maintenant | `systemctl --user start zteam-agents.service` |
| Couper la mise en ligne auto | `gh variable set DEPLOIEMENT_AUTO --body false` (remettre : `--body true`) |
| Revenir à une version | `gh workflow run cd.yml -f tag=v1.0.1` |
| Arrêter le minuteur | `systemctl --user disable --now zteam-agents.timer` |
| Journal du dernier cycle | `ls -t rapports/execution-*.log | head -1 | xargs less` |
