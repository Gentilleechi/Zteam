#!/usr/bin/env bash
# Génère les variantes des photos publiques validées (portraits et galerie).
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
sortie=assets/img/opt
travail=$(mktemp -d)
trap 'rm -rf -- "$travail"' EXIT

for outil in ffmpeg ffprobe; do
  command -v "$outil" >/dev/null || { printf '%s est requis.\n' "$outil" >&2; exit 1; }
done

shopt -s nullglob
photos=(media/equipe/*.webp media/zteam-*.webp)
(("${#photos[@]}" > 0)) || { printf 'Aucune photo publique trouvée.\n' >&2; exit 1; }

for photo in "${photos[@]}"; do
  nom=${photo##*/}
  nom=${nom%.*}
  largeur_source=$(ffprobe -v error -select_streams v:0 -show_entries stream=width -of csv=p=0 "$photo")
  precedente=0
  for cible in 480 960 1600; do
    largeur=$((cible < largeur_source ? cible : largeur_source))
    ((largeur > precedente)) || continue
    precedente=$largeur
    filtre="scale=${largeur}:-2:flags=lanczos"

    ffmpeg -nostdin -loglevel error -i "$photo" -frames:v 1 -map_metadata -1 \
      -vf "$filtre" -c:v libwebp -quality 76 -compression_level 6 "$travail/$nom-$largeur.webp"
    ffmpeg -nostdin -loglevel error -i "$photo" -frames:v 1 -map_metadata -1 \
      -vf "$filtre" -pix_fmt yuv420p -c:v libaom-av1 -still-picture 1 -cpu-used 5 -crf 32 \
      -threads 2 "$travail/$nom-$largeur.avif"
  done
done

octets=$(du -sb -- "$travail" | cut -f1)
if ((octets >= 6000000)); then
  printf 'Le lot généré dépasse le budget de 6 Mo (%s octets).\n' "$octets" >&2
  exit 1
fi

mkdir -p -- "$sortie"
cp -- "$travail"/* "$sortie/"
printf '%s variantes dans %s (%s octets dans le lot généré).\n' \
  "$(find "$travail" -type f | wc -l)" "$sortie" "$octets"
