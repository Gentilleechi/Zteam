#!/usr/bin/env bash
# Usage : scripts/preparer-clips.sh URL "00:01:10-00:01:16" "00:02:10-00:02:18"
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
if ! grep -qx 'AUTORISE=oui' video/DROITS.txt 2>/dev/null; then
  printf 'Mode B. Aucun téléchargement sans AUTORISE=oui dans video/DROITS.txt.\n' >&2
  exit 1
fi
if (($# < 2)) || [[ ! $1 =~ ^https://((www\.|m\.)?youtube\.com|youtu\.be)/[^[:space:]]+$ ]]; then
  printf 'Usage : %s URL_YOUTUBE "HH:MM:SS-HH:MM:SS" […]\n' "$0" >&2
  exit 1
fi
url=$1
shift

debuts=()
durees=()
for plage in "$@"; do
  if [[ ! $plage =~ ^([0-9]{2}):([0-5][0-9]):([0-5][0-9])-([0-9]{2}):([0-5][0-9]):([0-5][0-9])$ ]]; then
    printf 'Plage invalide (%s). Utilisez HH:MM:SS-HH:MM:SS.\n' "$plage" >&2
    exit 1
  fi
  debut=$((10#${BASH_REMATCH[1]} * 3600 + 10#${BASH_REMATCH[2]} * 60 + 10#${BASH_REMATCH[3]}))
  fin=$((10#${BASH_REMATCH[4]} * 3600 + 10#${BASH_REMATCH[5]} * 60 + 10#${BASH_REMATCH[6]}))
  duree=$((fin - debut))
  if ((duree < 4 || duree > 8)); then
    printf 'Le clip %s doit durer de 4 à 8 secondes.\n' "$plage" >&2
    exit 1
  fi
  debuts+=("$debut")
  durees+=("$duree")
done

for outil in yt-dlp ffmpeg ffprobe; do
  command -v "$outil" >/dev/null || { printf '%s est requis.\n' "$outil" >&2; exit 1; }
done
encodeurs=$(ffmpeg -hide_banner -encoders 2>/dev/null)
if [[ $encodeurs == *libx264* ]]; then
  h264=libx264
elif [[ $encodeurs == *libopenh264* ]]; then
  h264=libopenh264
else
  printf 'FFmpeg doit fournir un encodeur H.264 (libx264 ou libopenh264).\n' >&2
  exit 1
fi

travail=$(mktemp -d)
trap 'rm -rf -- "$travail"' EXIT
source=$(yt-dlp --ignore-config --no-simulate --no-playlist --no-progress -f 'bv[height<=1080]/b[height<=1080]' \
  --print after_move:filepath -o "$travail/source.%(ext)s" -- "$url")
duree_source=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$source")
duree_source=${duree_source%%.*}
[[ $duree_source =~ ^[0-9]+$ ]] || { printf 'Durée source inconnue.\n' >&2; exit 1; }

filtre='scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,hue=s=0,fps=30'
for i in "${!debuts[@]}"; do
  if ((debuts[i] + durees[i] > duree_source)); then
    printf 'La plage %s dépasse la durée de la vidéo.\n' "$((i + 1))" >&2
    exit 1
  fi
  printf -v nom 'clip-%02d' "$((i + 1))"
  entree=(-ss "${debuts[i]}" -i "$source" -map 0:v:0 -an -sn -dn -map_metadata -1)
  extrait=("${entree[@]}" -t "${durees[i]}" -vf "$filtre" -pix_fmt yuv420p)
  ffmpeg -nostdin -loglevel error "${extrait[@]}" -c:v "$h264" \
    -b:v 1800k -maxrate 2200k -bufsize 2200k -movflags +faststart "$travail/$nom.mp4"
  ffmpeg -nostdin -loglevel error "${extrait[@]}" -c:v libvpx-vp9 \
    -b:v 1500k -maxrate 2200k -bufsize 2200k "$travail/$nom.webm"
  ffmpeg -nostdin -loglevel error "${entree[@]}" -vf "$filtre" \
    -frames:v 1 -c:v libwebp -quality 82 "$travail/$nom.webp"
  for extension in mp4 webm; do
    octets=$(wc -c < "$travail/$nom.$extension")
    if ((octets >= 3000000)); then
      printf '%s.%s dépasse 3 Mo (%s octets).\n' "$nom" "$extension" "$octets" >&2
      exit 1
    fi
  done
done

mv -- "$travail"/clip-* video/
