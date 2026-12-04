#!/usr/bin/env bash
# Sauvegarde locale complète du site : bundle git (tout l'historique, toutes les branches et tags)
# + archive des fichiers de travail (médias compris, hors dépôt .git). Usage : scripts/sauvegarde.sh [dossier]
set -euo pipefail
cd "$(dirname "$0")/.."
DEST=${1:-$HOME/sauvegardes-zteam}
D=$(date +%Y-%m-%d_%H%M%S)
mkdir -p "$DEST"
git bundle create "$DEST/zteam_$D.bundle" --all
tar --exclude=.git --exclude=_site -czf "$DEST/zteam_fichiers_$D.tar.gz" -C .. "$(basename "$PWD")"
git bundle verify "$DEST/zteam_$D.bundle" >/dev/null
# garde les 30 dernières sauvegardes de chaque type
for p in 'zteam_2*.bundle' 'zteam_fichiers_*.tar.gz'; do ls -1t "$DEST"/$p 2>/dev/null | tail -n +31 | xargs -r rm -f; done
echo "Sauvegarde OK : $DEST/zteam_$D.bundle et zteam_fichiers_$D.tar.gz"
echo "Restauration : git clone $DEST/zteam_$D.bundle zteambjj"
