#!/usr/bin/env bash
# Assemble les fichiers publics du site dans _site/ (rien d'autre n'est mis en ligne).
set -euo pipefail
# Usage : construire.sh <version> [référence git]  — avec une référence (ex. un tag plus ancien),
# les fichiers publics sont extraits de cette version, même si elle ne contient pas ce script.
TAG=${1:?version}; REF=${2:-}
rm -rf _site && mkdir -p _site
if [ -n "$REF" ]; then
  git archive "$REF" -- index.html css js video media $(git ls-tree --name-only "$REF" CNAME) | tar -x -C _site
else
  cp -r index.html css js video media _site/
  [ -f CNAME ] && cp CNAME _site/
fi
echo "$TAG" > _site/version.txt
touch _site/.nojekyll
du -sh _site
