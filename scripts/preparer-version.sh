#!/usr/bin/env bash
# Prépare dans _site/ (ou $SORTIE) la version <tag> à mettre en ligne, pour un déploiement ou un retour arrière.
# 1. Si la release <tag> porte l'archive site-<tag>.tar (le site exact déjà mis en ligne ET vérifié), on la reprend
#    telle quelle : le retour arrière remet exactement ce qui marchait, sans dépendre des scripts actuels.
# 2. Sinon, on reconstruit les fichiers publics du tag avec les scripts actuels (scripts/construire.sh <tag> <tag>).
# Écrit « empreinte=<sha256 de index.html> » et « source=archive|reconstruction » dans $GITHUB_OUTPUT.
# SANS_ARCHIVE=1 force la reconstruction (tests).
set -euo pipefail
TAG=${1:?version}
OUT=${SORTIE:-_site}
ici=$(cd "$(dirname "$0")" && pwd)
source=reconstruction
if [ -z "${SANS_ARCHIVE:-}" ] && command -v gh >/dev/null; then
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  if gh release download "$TAG" -p "site-$TAG.tar" -D "$tmp" >/dev/null 2>&1; then
    rm -rf "$OUT" && mkdir -p "$OUT"
    tar -xf "$tmp/site-$TAG.tar" -C "$OUT"
    if [ "$(tr -d '[:space:]' < "$OUT/version.txt" 2>/dev/null)" = "$TAG" ] && [ -s "$OUT/index.html" ]; then
      source=archive
    else
      echo "Archive site-$TAG.tar incohérente : reconstruction."
    fi
  fi
fi
[ "$source" = reconstruction ] && bash "$ici/construire.sh" "$TAG" "$TAG"
empreinte=$(sha256sum "$OUT/index.html" | cut -d' ' -f1)
echo "Version $TAG prête ($source), index.html sha256 $empreinte"
{ echo "empreinte=$empreinte"; echo "source=$source"; } >> "${GITHUB_OUTPUT:-/dev/null}"
