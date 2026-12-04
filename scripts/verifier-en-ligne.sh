#!/usr/bin/env bash
# Vérifie le site en ligne : bonne version servie, page, styles, script et vidéos accessibles.
set -uo pipefail
URL=${1:?adresse}; TAG=${2:?version}; fail=0
for i in $(seq 1 24); do
  v=$(curl -fsSL --max-time 30 "${URL}version.txt?n=$RANDOM" 2>/dev/null || true)
  [ "$v" = "$TAG" ] && break
  [ "$i" -lt 24 ] && { echo "Attente de la mise en ligne de $TAG (servi : ${v:-rien})…"; sleep 15; }
done
[ "$v" = "$TAG" ] && echo "OK    version $TAG en ligne" || { echo "ÉCHEC version servie : ${v:-aucune}"; fail=1; }
for f in "" css/samurai-scroll.css js/samurai-scroll.js video/samurai.mp4 video/samurai-mobile.mp4 video/jiujitsu.mp4 video/jiujitsu-mobile.mp4 video/poster.webp; do
  code=$(curl -s --max-time 60 -o /dev/null -w '%{http_code}' "${URL}${f}?n=$RANDOM")
  [ "$code" = 200 ] && echo "OK    /${f} ($code)" || { echo "ÉCHEC /${f} ($code)"; fail=1; }
done
page=$(curl -fsSL --max-time 30 "$URL" 2>/dev/null || true)
grep -q 'samurai-stage' <<< "$page" && echo "OK    page complète (boucle samouraï présente)" || { echo "ÉCHEC contenu de la page"; fail=1; }
grep -q 'http-equiv="Content-Security-Policy"' <<< "$page" && echo "OK    politique de contenu (CSP) présente" || { echo "ÉCHEC CSP absente de la page en ligne"; fail=1; }
exit $fail
