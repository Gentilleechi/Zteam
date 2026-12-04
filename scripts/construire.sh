#!/usr/bin/env bash
# Assemble les fichiers publics du site dans _site/ (rien d'autre n'est mis en ligne).
set -euo pipefail
# Usage : construire.sh <version> [référence git]  — avec une référence (ex. un tag plus ancien),
# les fichiers publics sont extraits de cette version, même si elle ne contient pas ce script.
TAG=${1:?version}; REF=${2:-}
# SORTIE (facultatif) : dossier de sortie, _site par défaut (les tests construisent dans un dossier temporaire).
OUT=${SORTIE:-_site}
rm -rf "$OUT" && mkdir -p "$OUT"
if [ -n "$REF" ]; then
  git archive "$REF" -- index.html css js video media $(git ls-tree --name-only "$REF" CNAME) | tar -x -C "$OUT"
else
  cp -r index.html css js video media "$OUT"/
  [ -f CNAME ] && cp CNAME "$OUT"/
fi
echo "$TAG" > "$OUT/version.txt"
touch "$OUT/.nojekyll"
# Politique de contenu (CSP) : injectée dans la page publiée, empreintes des scripts inline recalculées ici.
node "$(dirname "$0")/injecter-csp.mjs" "$OUT/index.html"
du -sh "$OUT"
