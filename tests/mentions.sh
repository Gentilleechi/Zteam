#!/usr/bin/env bash
# Bloquant : aucune mention « à compléter / à vérifier / à préciser / à confirmer » ni « [À » dans les fichiers servis.
# Les points incertains vont dans RAPPORT.md, jamais sur le site (brief V2, section 1).
set -euo pipefail
cd "$(dirname "$0")/.."
motif='À COMPLÉTER|À VÉRIFIER|À PRÉCISER|À CONFIRMER|\[À|à compléter|à vérifier|à préciser|à confirmer'
trouve=$(grep -rnE "$motif" --include='*.html' --include='*.js' --include='*.css' --include='*.json' --include='*.xml' --include='*.txt' \
  --exclude-dir=.git --exclude-dir=.github --exclude-dir=.pilotage --exclude-dir=node_modules --exclude-dir=tests \
  --exclude-dir=scripts --exclude-dir=docs --exclude-dir=rapports --exclude-dir=prompts --exclude-dir=.claude --exclude-dir=.impeccable . || true)
if [ -n "$trouve" ]; then
  echo "ÉCHEC : mentions provisoires visibles sur le site :"; echo "$trouve"; exit 1
fi
echo "OK : aucune mention provisoire sur le site."
