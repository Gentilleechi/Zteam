#!/usr/bin/env bash
# Assemble les fichiers publics du site dans _site/ (rien d'autre n'est mis en ligne).
set -euo pipefail
# Usage : construire.sh <version> [référence git]  — avec une référence (ex. un tag plus ancien),
# les fichiers publics sont extraits de cette version, même si elle ne contient pas ce script.
TAG=${1:?version}; REF=${2:-}
# SORTIE (facultatif) : dossier de sortie, _site par défaut (les tests construisent dans un dossier temporaire).
OUT=${SORTIE:-_site}
rm -rf "$OUT" && mkdir -p "$OUT"
# Fichiers publics : rien d'autre n'est mis en ligne (assets/instagram, assets/video, scripts, tests… restent privés).
PUBLIC=(index.html css js video media assets/css assets/js assets/img club professeurs champions tarifs planning sitemap.xml robots.txt CNAME)
if [ -n "$REF" ]; then
  presents=(); for p in "${PUBLIC[@]}"; do [ -n "$(git ls-tree --name-only "$REF" -- "$p")" ] && presents+=("$p"); done
  git archive "$REF" -- "${presents[@]}" | tar -x -C "$OUT"
else
  for p in "${PUBLIC[@]}"; do [ -e "$p" ] && { mkdir -p "$OUT/$(dirname "$p")"; cp -r "$p" "$OUT/$(dirname "$p")/"; }; done
fi
echo "$TAG" > "$OUT/version.txt"
touch "$OUT/.nojekyll"
# Politique de contenu (CSP) : injectée dans la page publiée, empreintes des scripts inline recalculées ici.
while IFS= read -r -d '' page; do node "$(dirname "$0")/injecter-csp.mjs" "$page"; done < <(find "$OUT" -name '*.html' -print0)
du -sh "$OUT"
