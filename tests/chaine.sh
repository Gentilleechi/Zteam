#!/usr/bin/env bash
# Simulation locale de la chaîne de livraison, sans toucher au site en ligne ni à GitHub :
#  A. release.sh choisit le bon point de retour (dépôt git jetable + faux « gh »).
#  B. Un serveur HTTP local joue GitHub Pages : une version cassée est détectée par verifier-en-ligne.sh,
#     puis le retour arrière (preparer-version.sh, depuis l'archive vérifiée ou par reconstruction du tag)
#     remet une version que la vérification accepte.
# Usage : bash tests/chaine.sh   (Node, Python 3, git, curl ; aucune installation). Code de sortie 1 en cas d'échec.
set -uo pipefail
cd "$(dirname "$0")/.."
RACINE=$PWD
fail=0
ok()  { echo "OK    $1"; }
bad() { echo "ÉCHEC $1"; fail=1; }
W=$(mktemp -d); SERVEUR=""
trap '[ -n "$SERVEUR" ] && kill "$SERVEUR" 2>/dev/null; rm -rf "$W"' EXIT

# Faux gh : release view/create réussissent ; release download sert les archives de $FAUX_ARCHIVES.
mkdir -p "$W/bin" "$W/archives"
cat > "$W/bin/gh" <<'EOF'
#!/usr/bin/env bash
if [ "$1 $2" = "release download" ]; then
  tag=$3; shift 3; dest=.
  while [ $# -gt 0 ]; do case $1 in -D) dest=$2; shift 2 ;; *) shift ;; esac; done
  [ -f "$FAUX_ARCHIVES/site-$tag.tar" ] || exit 1
  mkdir -p "$dest" && cp "$FAUX_ARCHIVES/site-$tag.tar" "$dest/"; exit 0
fi
exit 0
EOF
chmod +x "$W/bin/gh"
export FAUX_ARCHIVES="$W/archives"
G=(git -c user.name=test -c user.email=test@example.invalid -c init.defaultBranch=main -c advice.detachedHead=false)

# ---------- A. Point de retour choisi par release.sh ----------
"${G[@]}" init -q --bare "$W/origine.git"
"${G[@]}" clone -q "$W/origine.git" "$W/depot" 2>/dev/null
cd "$W/depot"
mkdir -p scripts && cp "$RACINE/scripts/release.sh" scripts/
commit() { echo "$1" >> journal.txt; "${G[@]}" add -A; "${G[@]}" commit -qm "$1"; }
for v in v1.0.0 v1.0.1 v1.0.2; do commit "version $v"; "${G[@]}" tag -a "$v" -m "$v"; done
"${G[@]}" push -q origin main --tags
"${G[@]}" checkout -q -b branche-test; commit "hors main"; "${G[@]}" tag -a v9.9.9 -m hors-main; "${G[@]}" push -q origin v9.9.9
"${G[@]}" checkout -q main
lance() { # lance release.sh avec les variables données, affiche « tag precedent »
  local o="$W/sortie"; : > "$o"
  env PATH="$W/bin:$PATH" GITHUB_OUTPUT="$o" "$@" bash scripts/release.sh >/dev/null 2>&1 || { echo "erreur"; return; }
  echo "$(sed -n 's/^tag=//p' "$o") $(sed -n 's/^precedent=//p' "$o")"
}
attendu() { [ "$2" = "$3" ] && ok "release.sh : $1 → $2" || bad "release.sh : $1 → obtenu « $2 », attendu « $3 »"; }
commit "correctif 1"; "${G[@]}" push -q origin main
attendu "nouvelle version, site sur v1.0.2" "$(lance EN_LIGNE=v1.0.2)" "v1.0.3 v1.0.2"
commit "correctif 2"; "${G[@]}" push -q origin main
attendu "nouvelle version alors que le site est revenu à v1.0.1 (retour antérieur)" "$(lance EN_LIGNE=v1.0.1)" "v1.0.4 v1.0.1"
commit "correctif 3"; "${G[@]}" push -q origin main
attendu "version servie illisible (texte inattendu) → tag précédent" "$(lance EN_LIGNE='<html>v1.0.0')" "v1.0.5 v1.0.4"
attendu "relance sur un commit déjà publié, site déjà dessus → tag précédent" "$(lance EN_LIGNE=v1.0.5)" "v1.0.5 v1.0.4"
attendu "version servie hors de main → refusée, tag précédent" "$(lance TAG_DEMANDE=v1.0.2 EN_LIGNE=v9.9.9)" "v1.0.2 v1.0.1"
attendu "redéploiement manuel de v1.0.0, site sur v1.0.5 → retour à v1.0.5" "$(lance TAG_DEMANDE=v1.0.0 EN_LIGNE=v1.0.5)" "v1.0.0 v1.0.5"
attendu "exercice, site sur v1.0.5 → redéploie v1.0.5 et y revient" "$(lance EXERCICE=true EN_LIGNE=v1.0.5)" "v1.0.5 v1.0.5"
attendu "exercice sans version servie lisible → refus" "$(lance EXERCICE=true EN_LIGNE=)" "erreur"
cd "$RACINE"

# ---------- B. Déploiement cassé, détection, retour arrière ----------
WWW="$W/www"; mkdir -p "$WWW"
python3 - "$WWW" > "$W/port" 2>/dev/null <<'EOF' &
import functools, http.server, socketserver, sys
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(H, directory=sys.argv[1]))
print(s.server_address[1], flush=True); s.serve_forever()
EOF
SERVEUR=$!
for _ in $(seq 1 50); do [ -s "$W/port" ] && break; sleep 0.1; done
URL="http://127.0.0.1:$(cat "$W/port")/"
servir()   { rm -rf "${WWW:?}"/* "$WWW"/.nojekyll; cp -r "$1"/. "$WWW"/; }   # « mise en ligne »
empr()     { sha256sum "$1/index.html" | cut -d' ' -f1; }
verifier() { ESSAIS=1 PAUSE=0 EMPREINTE="$2" bash scripts/verifier-en-ligne.sh "$URL" "$1" > "$W/verif.txt" 2>&1; }

SORTIE="$W/bon" bash scripts/construire.sh v0.0.1 HEAD >/dev/null 2>&1 || bad "construction de la version de référence"
servir "$W/bon"
verifier v0.0.1 "$(empr "$W/bon")" && ok "version saine vérifiée en ligne (simulation)" || { bad "version saine refusée"; cat "$W/verif.txt"; }

SORTIE="$W/casse" bash scripts/construire.sh v0.0.2 HEAD >/dev/null 2>&1
rm -f "$W/casse/$(grep -oE 'data-src="video/[^"]+\.mp4"' "$W/casse/index.html" | head -1 | cut -d'"' -f2)"   # vidéo du héros (data-src)
servir "$W/casse"
verifier v0.0.2 "$(empr "$W/casse")" && bad "vidéo manquante non détectée" || ok "version cassée détectée (vidéo manquante : $(grep -c ÉCHEC "$W/verif.txt") échec)"

SORTIE="$W/neuf" bash scripts/construire.sh v0.0.3 HEAD >/dev/null 2>&1
echo '<!-- nouvelle page -->' >> "$W/neuf/index.html"
servir "$W/bon"; echo v0.0.3 > "$WWW/version.txt"   # version.txt à jour mais page périmée (cache)
verifier v0.0.3 "$(empr "$W/neuf")" && bad "page périmée non détectée" || ok "page périmée détectée malgré une version.txt à jour"

servir "$W/casse"   # le site est cassé : retour arrière
tar -cf "$FAUX_ARCHIVES/site-v0.0.1.tar" -C "$W/bon" .
o="$W/gho"; : > "$o"
PATH="$W/bin:$PATH" GITHUB_OUTPUT="$o" SORTIE="$W/retour" bash scripts/preparer-version.sh v0.0.1 >/dev/null 2>&1
grep -qx 'source=archive' "$o" && ok "retour arrière : archive vérifiée reprise telle quelle" || bad "retour arrière : archive non utilisée ($(cat "$o"))"
servir "$W/retour"
verifier v0.0.1 "$(sed -n 's/^empreinte=//p' "$o")" && ok "retour arrière depuis l'archive : site de nouveau vérifié" || { bad "retour arrière depuis l'archive non vérifié"; cat "$W/verif.txt"; }

T=$(git tag -l 'v*' --sort=-v:refname 2>/dev/null | head -1)
if [ -n "$T" ]; then
  mkdir -p "$W/x"; echo "autre" > "$W/x/version.txt"
  tar -cf "$FAUX_ARCHIVES/site-$T.tar" -C "$W/x" .   # archive incohérente : doit être ignorée
  : > "$o"
  PATH="$W/bin:$PATH" GITHUB_OUTPUT="$o" SORTIE="$W/retour2" bash scripts/preparer-version.sh "$T" >/dev/null 2>&1
  grep -qx 'source=reconstruction' "$o" && ok "retour arrière : archive incohérente ignorée, $T reconstruit depuis le tag" || bad "retour arrière : reconstruction de $T ($(cat "$o"))"
  servir "$W/retour2"
  verifier "$T" "$(sed -n 's/^empreinte=//p' "$o")" && ok "retour arrière par reconstruction de $T : site vérifié" || { bad "reconstruction de $T non vérifiée"; cat "$W/verif.txt"; }
else
  echo "NOTE  aucun tag v* dans ce clone : reconstruction depuis un tag non testée (cloner avec les tags)"
fi
exit $fail
