#!/usr/bin/env bash
# Assemble les fichiers publics du site dans _site/ (rien d'autre n'est mis en ligne).
set -euo pipefail
TAG=${1:?version}
rm -rf _site && mkdir -p _site
cp -r index.html css js video media _site/
[ -f CNAME ] && cp CNAME _site/
echo "$TAG" > _site/version.txt
touch _site/.nojekyll
du -sh _site
