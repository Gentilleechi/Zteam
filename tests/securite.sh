#!/usr/bin/env bash
# Contrôles de sécurité du dépôt ZTEAM (sans dépendance). Code de sortie 1 si un problème bloquant est trouvé.
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0
ok()   { echo "OK    $1"; }
bad()  { echo "ÉCHEC $1"; fail=1; }

# 1. Secrets dans les fichiers suivis
PAT='(api[_-]?key|secret[_-]?key|client[_-]?secret|password|passwd)[[:space:]]*[:=][[:space:]]*["'"'"'][^"'"'"']{8,}|BEGIN [A-Z ]*PRIVATE KEY|ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{30,}|AKIA[0-9A-Z]{16}'
hits=$(git grep -nIE "$PAT" -- ':!tests/securite.sh' ':!.claude/agents/securite.md' 2>/dev/null || true)
[ -z "$hits" ] && ok "Aucun secret dans les fichiers suivis" || bad "Secret possible :
$hits"

# 2. Fichiers sensibles ou trop lourds
sens=$(git ls-files | grep -E '(^|/)\.env|\.pem$|\.key$|id_rsa' || true)
[ -z "$sens" ] && ok "Aucun fichier sensible suivi" || bad "Fichiers sensibles suivis : $sens"
big=$(git ls-files -z | xargs -0 -I{} sh -c 'test -f "{}" && [ $(stat -c%s "{}") -gt 52428800 ] && echo "{}"' || true)
[ -z "$big" ] && ok "Aucun fichier > 50 Mo" || bad "Fichiers > 50 Mo : $big"

# 3. Workflows GitHub Actions
for f in .github/workflows/*.yml; do
  grep -q 'pull_request_target' "$f" && bad "$f utilise pull_request_target"
  grep -qE '^permissions:' "$f" || bad "$f n'a pas de bloc permissions au niveau racine"
  grep -nE '\$\{\{ *github\.event\.(issue|comment|pull_request)\.(title|body)' "$f" | grep -q 'run:' && bad "$f injecte du texte d'issue/PR dans une commande"
  grep -nE 'uses: [^@]+$' "$f" && bad "$f : action sans version"
done
[ $fail -eq 0 ] && ok "Workflows : permissions déclarées, pas de pull_request_target, actions versionnées"

# 4. Liens externes ouverts dans un nouvel onglet
nr=$(grep -oE '<a [^>]*target="_blank"[^>]*>' index.html | grep -vE 'rel="[^"]*(noreferrer|noopener)' || true)
[ -z "$nr" ] && ok "Liens target=_blank protégés (rel=noreferrer)" || bad "Liens sans rel=noreferrer : $nr"

exit $fail
