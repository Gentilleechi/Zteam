#!/usr/bin/env bash
# Sauvegarde locale complète du site : bundle git (tout l'historique, toutes les branches et tags)
# + archive des fichiers de travail (médias et fichiers non suivis compris, hors .git, _site et copies de travail
# des agents) + empreintes sha256. Usage : scripts/sauvegarde.sh [dossier]   (défaut : ~/sauvegardes-zteam)
# Planifiée chaque jour par scripts/systemd/zteam-sauvegarde.timer, et lancée au début de chaque cycle de l'autopilote.
# Restauration : voir LISEZMOI.md, « Sauvegardes et restauration ».
set -euo pipefail
umask 077   # l'archive peut contenir des fichiers locaux non suivis : lisible par toi seul
cd "$(dirname "$0")/.."
DEST=${1:-$HOME/sauvegardes-zteam}
GARDER=${GARDER:-30}
D=$(date +%Y-%m-%d_%H%M%S)
mkdir -p "$DEST"
# Récupère d'abord l'état de GitHub (branches et tags distants) si le réseau répond ; sinon on sauvegarde le local.
GIT_TERMINAL_PROMPT=0 timeout 60 git fetch -q --tags origin 2>/dev/null || echo "Note : GitHub injoignable, sauvegarde de l'état local uniquement."
B="$DEST/zteam_$D.bundle"; A="$DEST/zteam_fichiers_$D.tar.gz"
git bundle create -q "$B" --all
git bundle verify -q "$B" >/dev/null 2>&1 || { echo "Bundle invalide : $B" >&2; exit 1; }
# tar renvoie 1 si un fichier change pendant la lecture (journal en cours d'écriture) : ce n'est pas une erreur ici.
rc=0
tar --exclude=.git --exclude=_site --exclude=.claude/worktrees --warning=no-file-changed \
  -czf "$A" -C .. "$(basename "$PWD")" || rc=$?
[ "$rc" -le 1 ] || { echo "Archive des fichiers en échec (tar : $rc)" >&2; exit 1; }
tar -tzf "$A" >/dev/null
(cd "$DEST" && sha256sum "$(basename "$B")" "$(basename "$A")" > "zteam_$D.sha256")
# garde les $GARDER dernières sauvegardes de chaque type
for p in 'zteam_2*.bundle' 'zteam_fichiers_*.tar.gz' 'zteam_2*.sha256'; do
  ls -1t "$DEST"/$p 2>/dev/null | tail -n +$((GARDER+1)) | xargs -r rm -f
done
echo "Sauvegarde OK : $B ($(du -h "$B" | cut -f1)) et $A ($(du -h "$A" | cut -f1))"
echo "Restauration : git clone $B zteambjj   (détails : LISEZMOI.md)"
