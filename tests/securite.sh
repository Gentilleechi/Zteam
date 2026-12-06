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
  # permissions racine en lecture seule : l'écriture se donne job par job
  awk '/^permissions:/{p=1;next} p&&/^[^ #]/{p=0} p&&/write/{print FILENAME": "$0; e=1} END{exit !e}' "$f" && bad "$f : écriture accordée au niveau racine"
  # aucune expression ${{ }} dans une commande run: (injection) : les valeurs passent par env:
  awk '
    /^[[:space:]]*(- )?run:/ { r=1; i=match($0,/[^ -]/); line=$0; sub(/^[^:]*run:[[:space:]]*/,"",line)
                               if (line !~ /^[|>]/ && index(line,"${{")) { print FILENAME":"NR": "$0; e=1 }
                               if (line !~ /^[|>]/) r=0; next }
    r { if ($0 ~ /^[[:space:]]*$/) next; j=match($0,/[^ ]/); if (j<=i) { r=0 } else if (index($0,"${{")) { print FILENAME":"NR": "$0; e=1 } }
    END { exit !e }' "$f" && bad "$f : expression \${{ }} dans une commande run: (passer par env:)"
done
[ $fail -eq 0 ] && ok "Workflows : permissions racine en lecture, pas de pull_request_target, actions versionnées, aucune expression dans run:"

# 3 bis. Scripts shell syntaxiquement valides
syn=0
for s in scripts/*.sh tests/*.sh; do bash -n "$s" 2>/dev/null || { bad "$s : erreur de syntaxe bash"; syn=1; }; done
[ $syn -eq 0 ] && ok "Syntaxe des scripts shell vérifiée"

# 4. Liens externes ouverts dans un nouvel onglet
nr=$(find . -name '*.html' -not -path './_site/*' -not -path './node_modules/*' -not -path './.claude/*' -not -path './demo/*' -not -path './templates/*' -print0 | xargs -0 grep -ohE '<a [^>]*target="_blank"[^>]*>' | grep -vE 'rel="[^"]*(noreferrer|noopener)' || true)
[ -z "$nr" ] && ok "Liens target=_blank protégés (rel=noreferrer)" || bad "Liens sans rel=noreferrer : $nr"

# 5. Politique de contenu (CSP) du site publié : construction réelle, puis contrôle de la balise
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
if SORTIE="$tmp" bash scripts/construire.sh controle >/dev/null 2>"$tmp.err"; then
  while IFS= read -r -d '' page; do
    csp=$(grep -o 'http-equiv="Content-Security-Policy" content="[^"]*"' "$page" || true)
    ss=$(sed -n 's/.*[ "]\(script-src [^;"]*\).*/\1/p' <<< "$csp")
    [ -n "$csp" ] && ok "CSP présente : ${page#$tmp/}" || bad "CSP absente : ${page#$tmp/}"
    [ -n "$ss" ] || bad "script-src absent de la CSP : ${page#$tmp/}"
    grep -qE "unsafe-inline|unsafe-eval" <<< "$ss" && bad "script-src contient unsafe-inline ou unsafe-eval" || { [ -n "$ss" ] && ok "script-src sans unsafe-inline ni unsafe-eval : ${page#$tmp/}"; }
    manque=0
    while IFS= read -r h; do grep -qF "'$h'" <<< "$ss" || { bad "Empreinte absente de la CSP : $h"; manque=1; }; done < <(
      node -e "const h=require('fs').readFileSync(process.argv[1],'utf8'),c=require('crypto');for(const m of h.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)){if(/\\ssrc=/.test(m[1])||/ld\\+json/.test(m[1]))continue;console.log('sha256-'+c.createHash('sha256').update(m[2]).digest('base64'))}" "$page")
    [ $manque -eq 0 ] && ok "Empreintes des scripts inline dans la CSP : ${page#$tmp/}"
  done < <(find "$tmp" -name '*.html' -print0)
else
  bad "Construction du site impossible : $(head -c 300 "$tmp.err")"
fi
rm -f "$tmp.err"

exit $fail
