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
1. Mercredi et dimanche à 20 h 07, `scripts/autopilote.sh` (minuteur systemd) lance `/pipeline`, `/ameliorer-site`, `/publier-site`, `/verifier-pr`.
2. Les agents travaillent sur une branche, testent, contrôlent, ouvrent une PR **sans** fusion automatique.
3. `/verifier-pr` (agent `revue-pr`) relit chaque PR d'agent : tout est bon → il active la fusion automatique ;
   petit défaut → il corrige sur la branche, relance les tests, puis active la fusion ; problème non corrigeable ou dangereux
   → **PR bloquée** : label `bloquee`, issue « Anomalie PR #N » qui t'est assignée (e-mail), notification sur le PC.
   Le site en ligne ne change pas. Pour débloquer : corrige ou décide, retire le label `bloquee` (revue au prochain passage),
   ou fusionne toi-même (`gh pr merge --squash N`), ou ferme la PR.
4. Tests et sécurité verts → fusion → `cd.yml` crée la version (ceinture), met en ligne, vérifie, revient en arrière si besoin.
5. Chaque matin, `surveillance.yml` vérifie le site et ouvre une issue en cas de problème ; le prochain `/pipeline` la traite.

**Tes commandes utiles**
| Pour… | Commande |
|---|---|
| Voir l'état de tout | `/pipeline` dans Claude Code ouvert dans `~/zteambjj` |
| Faire relire les PR ouvertes | `/verifier-pr` |
| Voir les PR bloquées | `gh pr list --label bloquee` |
| Contrôler les clés des agents | `bash scripts/verifier-cles.sh` |
| Lancer un cycle maintenant | `systemctl --user start zteam-agents.service` |
| Couper la mise en ligne auto | `gh variable set DEPLOIEMENT_AUTO --body false` (remettre : `--body true`) |
| Revenir à une version | `gh workflow run cd.yml -f tag=v1.0.1` |
| Tester le retour arrière (rien ne change en ligne) | `gh workflow run cd.yml -f exercice=true` |
| Sauvegarder maintenant | `bash scripts/sauvegarde.sh` |
| Arrêter le minuteur | `systemctl --user disable --now zteam-agents.timer` |
| Journal du dernier cycle | `ls -t rapports/execution-*.log | head -1 | xargs less` |

**Retour arrière automatique** : avant chaque mise en ligne, la chaîne note la version réellement servie
(`version.txt`). Si la nouvelle version échoue à la vérification (version, page identique à celle construite,
CSP, chaque fichier référencé par la page), le site revient à **cette** version, puis la vérifie de nouveau.
Chaque version vérifiée est archivée dans sa release (`site-vX.Y.Z.tar`) : le retour remet ces fichiers exacts.
L'exercice (`-f exercice=true`) redéploie la version en ligne, simule un échec et vérifie le retour : l'exécution
finit en rouge **par construction** (étape « Exercice — échec simulé ») ; ce qui compte est le job `retour-arriere` vert.
En local, `bash tests/chaine.sh` simule tout cela en quelques secondes (lancé aussi par la CI).

## 6 bis. Envoi vers l'hébergement OVH (SFTP)

Le workflow `ovh.yml` envoie vers OVH (dossier `www`) **exactement** le site que « Livraison et déploiement continus » vient
de publier et de vérifier sur GitHub Pages : fichiers publics seulement (`index.html`, `css`, `js`, `video`, `media`,
`version.txt`). **Rien n'est jamais supprimé sur le serveur** : seuls les fichiers nouveaux ou modifiés sont envoyés.

**État de départ : inactif.** Pour l'activer :
1. Secrets (déjà en place) : `OVH_FTP_HOST`, `OVH_FTP_USER`, `OVH_FTP_PASSWORD`.
2. Variable `OVH_SFTP_EMPREINTE` (obligatoire) : l'empreinte de la clé du serveur SFTP, vue dans l'espace client OVH
   ou obtenue avec `ssh-keyscan <serveur> 2>/dev/null | ssh-keygen -lf -` (valeur `SHA256:…`). Sans elle, ou si le serveur
   présente une autre clé, l'envoi est refusé.
3. Facultatif : variable `OVH_SFTP_PORT` (22 par défaut).
4. Essai : Actions → « Envoi vers OVH (SFTP) » → *Run workflow*, case « Mode test » cochée. Le workflow se connecte, vérifie
   l'empreinte et le dossier `www`, et liste ce qui serait envoyé sans rien écrire.
5. Variable `DEPLOIEMENT_OVH` = `true` : l'envoi devient automatique après chaque fusion dans `main`.

Interrupteurs : `DEPLOIEMENT_AUTO=false` arrête tout envoi réel, comme pour GitHub Pages. `DEPLOIEMENT_OVH` absente ou différente
de `true` arrête l'envoi OVH seul. Le mode test reste toujours possible. Lancement manuel d'une version précise : champ « version »
(ex. `v1.0.5`, à partir des versions qui ont une archive `site-vX.Y.Z.tar` dans leur release).

## 7. Clé GitHub des agents (GitHub App)

Les agents n'utilisent jamais ton compte. Depuis le 5 déc. 2026, ils passent par une **GitHub App privée « ZTEAM agents »**
installée sur le seul dépôt Zteam : ses jetons durent 1 h et se régénèrent tout seuls (`scripts/jeton-app.sh`), il n'y a
plus d'échéance à surveiller. Droits : contenu, pull requests, issues (écriture) ; contrôles, statuts (lecture) ;
Actions (relance). **Pas** de droit sur les workflows, pas de webhook, pas d'administration. La protection de `main`
(PR + `tests` + `securite`) et la règle des tags `v*` s'appliquent à l'App comme à tout le monde.

**Créer et installer l'App (une fois, dans un terminal normal)** :
```bash
cd ~/zteambjj && bash scripts/creer-app-github.sh
```
Le navigateur s'ouvre : clic sur « 1. Créer l'App sur GitHub », puis « Create GitHub App » sur GitHub ; puis
« 2. Installer l'App » → « Only select repositories » → Zteam → « Install ». Le script vérifie tout et écrit la clé
dans `~/.config/zteam/app/` (jamais dans le dépôt ; ne la copie nulle part). Il est relançable : il reprend où il s'est arrêté.

Tant que l'App n'est pas configurée, l'autopilote utilise l'ancien jeton `~/.config/zteam/token` (échéance 4 mars 2027).
Quand l'App a fait un cycle sans erreur : supprime ce jeton sur https://github.com/settings/personal-access-tokens puis
`rm ~/.config/zteam/token`.

**Contrôle quotidien des clés** (agent `cles`) : l'App fournit-elle un jeton valide ? l'ancien jeton arrive-t-il à échéance
(alerte à J-7) ? En cas de souci : notification sur le PC, issue `cles` qui t'est assignée, journal `rapports/cles-AAAA-MM-JJ.log`.
Installer le minuteur (une fois) :
```bash
cp ~/zteambjj/scripts/systemd/zteam-cles.* ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now zteam-cles.timer
systemctl --user list-timers 'zteam-*'
```
Essai sans rien envoyer : `ZTEAM_SIMULATION=1 ZTEAM_TEST_MAINTENANT="2027-02-25 09:00" bash scripts/verifier-cles.sh`.

## 8. Sauvegardes et restauration

Trois copies indépendantes (GitHub suspend les workflows planifiés d'un dépôt public après 60 jours sans activité :
s'il ne se passe plus rien sur le dépôt, vérifie l'onglet Actions) :
| Où | Quoi | Quand | Durée |
|---|---|---|---|
| `~/sauvegardes-zteam/` (ton PC) | bundle git complet + archive des fichiers (médias et fichiers non suivis compris) + `.sha256` | chaque jour à 12 h 30, et au début de chaque cycle de l'autopilote | 30 dernières |
| GitHub, onglet Actions, « Sauvegarde hebdomadaire » | bundle de toutes les branches et tags + issues, PR, releases (JSON) | chaque lundi | 90 jours |
| Releases GitHub | `site-vX.Y.Z.tar` : le site exact mis en ligne et vérifié | à chaque version | permanent |

La copie GitHub ne protège pas contre la perte du dépôt lui-même : c'est la copie locale qui compte alors
(idéalement recopiée de temps en temps sur un disque externe).

**Installer la sauvegarde quotidienne** (une fois, sans sudo) :
```bash
cp scripts/systemd/zteam-sauvegarde.* ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now zteam-sauvegarde.timer
systemctl --user list-timers 'zteam-*'          # vérifier la prochaine exécution
journalctl --user -u zteam-sauvegarde -n 20      # journal de la dernière sauvegarde
```

**Restaurer depuis une sauvegarde locale**
```bash
cd ~/sauvegardes-zteam && sha256sum -c zteam_AAAA-MM-JJ_HHMMSS.sha256   # intégrité
# a) le dépôt (branche main) :
git clone -b main zteam_AAAA-MM-JJ_HHMMSS.bundle ~/zteambjj-restaure
cd ~/zteambjj-restaure && git remote set-url origin https://github.com/Gentilleechi/Zteam.git
# b) toutes les branches et tous les tags (copie exacte) :
git clone --mirror zteam_AAAA-MM-JJ_HHMMSS.bundle ~/zteam-complet.git
# c) les fichiers non suivis par git (médias déposés, BRIEF en cours, rapports) :
mkdir -p ~/zteam-fichiers && tar -xzf zteam_fichiers_AAAA-MM-JJ_HHMMSS.tar.gz -C ~/zteam-fichiers
```
Si le dépôt GitHub a disparu : crée un dépôt vide `Zteam`, puis depuis `~/zteam-complet.git` :
`git push https://github.com/Gentilleechi/Zteam.git 'refs/heads/*:refs/heads/*' 'refs/tags/*:refs/tags/*'`
(branches et tags seulement, sur un dépôt **vide** ; remets ensuite la protection de `main` et la variable `DEPLOIEMENT_AUTO`).
Les sauvegardes locales contiennent aussi les références `origin/...` : elles ne doivent pas être poussées.

**Restaurer depuis GitHub** : Actions → « Sauvegarde hebdomadaire » → dernière exécution → artefact
`sauvegarde-AAAA-MM-JJ` (ou `gh run download <id> -n sauvegarde-AAAA-MM-JJ`), puis `sha256sum -c SHA256SUMS`
et les mêmes commandes `git clone` que ci-dessus sur le fichier `.bundle`.

**Remettre en ligne une version précise sans GitHub Actions** : télécharge `site-vX.Y.Z.tar` depuis la release,
`tar -xf site-vX.Y.Z.tar -C dossier/` : c'est le site complet, prêt à être servi tel quel.

## 9. Tarifs et paiement HelloAsso (section #tarifs)

La section **Tarifs** est rendue par JavaScript depuis une donnée unique, dans `index.html` (bloc `<script>` commençant par « TARIFS 2026-2027 »).

- **Ouvrir les cotisations annuelles** (quand elles sont actives dans HelloAsso) : passer `COTISATIONS_ANNUELLES_OUVERTES` de `false` à `true`. Les six offres annuelles passent alors de « Contactez le club » (lien vers `#contact`) à « Payer sur HelloAsso ». Une offre peut aussi être pilotée seule via son champ `enVente`.
- **Changer un prix ou une offre** : modifier le tableau `TARIFS` (champs `nom`, `prix`, `troisFois`, `detail`, `enVente`).
- Tous les boutons actifs pointent vers la même page d'adhésion (constante `HELLOASSO`), en simple lien `target="_blank" rel="noopener"` : aucun script ni iframe HelloAsso n'est chargé (CSP).
- **Sans JavaScript**, un bloc `<noscript>` de la section reprend les prix. Il est à tenir à la main en parallèle ; `node tests/run.mjs` vérifie que chaque prix du tableau y figure.
- Seuls les tarifs 2026-2027 sont affichés (pas d'anciens tarifs, ni inscription compétition Villebon, ni Pack NoGi).
