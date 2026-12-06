#!/usr/bin/env bash
# Vérifie le site en ligne : bonne version servie, page identique à celle construite (si EMPREINTE est fournie),
# politique de contenu présente, et chaque fichier local référencé par la page (styles, scripts, vidéos, images)
# accessible. La liste des fichiers est lue dans la page servie : renommer une vidéo ne casse pas la vérification.
# Usage : verifier-en-ligne.sh <adresse terminée par /> <version>
# Variables facultatives : EMPREINTE (sha256 attendu de index.html), ESSAIS (24) et PAUSE (15 s) pour l'attente.
set -uo pipefail
URL=${1:?adresse}; TAG=${2:?version}; fail=0
ESSAIS=${ESSAIS:-24}; PAUSE=${PAUSE:-15}
# GitHub Pages met les fichiers en cache 10 min : chaque requête porte un paramètre unique pour lire la version fraîche.
frais() { echo "n=$(date +%s%N)$RANDOM"; }
v=""
for i in $(seq 1 "$ESSAIS"); do
  v=$(curl -fsSL --max-time 30 "${URL}version.txt?$(frais)" 2>/dev/null | tr -d '[:space:]' || true)
  [ "$v" = "$TAG" ] && break
  [ "$i" -lt "$ESSAIS" ] && { echo "Attente de la mise en ligne de $TAG (servi : ${v:-rien})…"; sleep "$PAUSE"; }
done
[ "$v" = "$TAG" ] && echo "OK    version $TAG en ligne" || { echo "ÉCHEC version servie : ${v:-aucune}"; fail=1; }

tmp=$(mktemp); trap 'rm -f "$tmp"' EXIT
curl -fsSL --max-time 30 "${URL}?$(frais)" -o "$tmp" 2>/dev/null || : > "$tmp"
page=$(cat "$tmp")
if [ -n "${EMPREINTE:-}" ]; then
  e=$(sha256sum "$tmp" | cut -d' ' -f1)
  [ "$e" = "$EMPREINTE" ] && echo "OK    page servie identique à la page construite" \
    || { echo "ÉCHEC page servie différente de la page construite (cache ou mauvais déploiement)"; fail=1; }
fi
grep -q 'id="accueil"' <<< "$page" && grep -q 'class="site-footer"' <<< "$page" && echo "OK    page complète (accueil et pied de page présents)" || { echo "ÉCHEC contenu de la page"; fail=1; }
# Pages intérieures liées depuis l'accueil (club/, professeurs/…) : chacune doit répondre et porter sa CSP.
for p in $(grep -oE 'href="[a-z-]+/"' <<< "$page" | sed -E 's/href="(.*)"/\1/' | sort -u); do
  sp=$(curl -fsSL --max-time 30 "${URL}${p}?$(frais)" 2>/dev/null || true)
  grep -q 'http-equiv="Content-Security-Policy"' <<< "$sp" && echo "OK    /${p} en ligne (CSP présente)" || { echo "ÉCHEC page /${p} absente ou sans CSP"; fail=1; }
done
grep -q 'http-equiv="Content-Security-Policy"' <<< "$page" && echo "OK    politique de contenu (CSP) présente" || { echo "ÉCHEC CSP absente de la page en ligne"; fail=1; }

# Fichiers locaux référencés : attributs (src, href, poster, data-*) et url(...) des styles en ligne.
refs=$( { grep -oE '(src|href|poster|data-[a-z-]+)="[^"]+"' <<< "$page" | sed -E 's/^[^=]+="(.*)"$/\1/'
          grep -oE 'url\([^)]+\)' <<< "$page" | sed -E "s/^url\(['\"]?//; s/['\"]?\)$//"; } \
  | grep -E '\.(css|js|mjs|mp4|webm|webp|avif|png|jpe?g|gif|svg|ico|woff2?)(\?.*)?$' \
  | grep -vE '^(https?:|//|/|data:|#|mailto:|tel:)' | sed -E 's/\?.*$//; s#^\./##' | sort -u)
n=$(grep -c . <<< "$refs")
[ "$n" -gt 0 ] && echo "OK    $n fichiers locaux référencés par la page" || { echo "ÉCHEC aucun fichier local trouvé dans la page"; fail=1; }
while IFS= read -r f; do
  [ -z "$f" ] && continue
  code=$(curl -s --max-time 60 -o /dev/null -w '%{http_code}' "${URL}${f}?$(frais)")
  [ "$code" = 200 ] && echo "OK    /${f} ($code)" || { echo "ÉCHEC /${f} ($code)"; fail=1; }
done <<< "$refs"
exit $fail
