# Agents ZTEAM — installation sur ton PC Fedora

## 1. Copier le pack dans le dossier du site
Décompresse l'archive **à la racine du dossier de ton site** (là où se trouve `index.html`).
Si tu as déjà un `CLAUDE.md`, fusionne les deux à la main.

```bash
cd ~/zteambjj                      # adapte le chemin
unzip ~/Téléchargements/zteam-agents.zip -d .
chmod +x scripts/autopilote.sh
git init 2>/dev/null; git add -A; git commit -m "Ajout des agents ZTEAM"
```

## 2. Brancher Runway dans Claude Code
```bash
claude mcp add --transport http runway https://mcp.runwayml.com/mcp
```
Au premier usage, Claude Code ouvre le navigateur pour te connecter à ton compte Runway.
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
