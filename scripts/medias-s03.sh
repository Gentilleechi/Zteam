#!/usr/bin/env bash
# Dépendances : ImageMagick 7 et FFmpeg (libx264, libaom-av1 si besoin).
# FFMPEG peut pointer vers un autre binaire FFmpeg compatible.
set -euo pipefail
export LC_ALL=C
cd "$(dirname "$0")/.."

ffmpeg=${FFMPEG:-ffmpeg}
photos=assets/instagram/sprint03
source_video=assets/video/officielle-galion.mp4
portrait='crop=432:768:456:0'
temp=$(mktemp -d)
trap 'rm -rf -- "$temp"' EXIT
mkdir "$temp/video" "$temp/photos"

poids() {
  wc -c < "$1"
}

verifier_poids() {
  local fichier=$1 limite=$2 octets
  octets=$(poids "$fichier")
  if (( octets == 0 || octets > limite )); then
    printf '%s : %s octets, limite %s\n' "$fichier" "$octets" "$limite" >&2
    return 1
  fi
}

encoder_video() {
  local nom=$1 filtre=$2 limite=$3 crf sortie="$temp/video/$1.mp4"
  for crf in 24 25 26 27 28 29 30; do
    "$ffmpeg" -nostdin -v error -y -i "$source_video" -map 0:v:0 -vf "$filtre" \
      -c:v libx264 -preset slow -threads 4 -profile:v high -crf "$crf" \
      -pix_fmt yuv420p -map_metadata -1 -movflags +faststart "$sortie"
    if (( $(poids "$sortie") <= limite )); then
      printf '%s : CRF %s, %s octets\n' "$nom" "$crf" "$(poids "$sortie")"
      break
    fi
  done
  verifier_poids "$sortie" "$limite"
}

encoder_webp() {
  local entree=$1 sortie=$2 limite=$3 qualite
  for qualite in 82 78 74 70 66 62 58; do
    magick "$entree" -strip -define webp:method=6 -quality "$qualite" "$sortie"
    (( $(poids "$sortie") <= limite )) && break
  done
  verifier_poids "$sortie" "$limite"
}

encoder_avif() {
  local entree=$1 sortie=$2 crf
  # FFmpeg/libaom assure l'encodage sur les installations Magick sans AVIF.
  for crf in 29 33 37 41 45; do
    "$ffmpeg" -nostdin -v error -y -i "$entree" -frames:v 1 -map_metadata -1 \
      -vf 'scale=out_color_matrix=bt709:out_range=full,format=yuv420p' \
      -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 -color_range pc \
      -c:v libaom-av1 -still-picture 1 -cpu-used 5 -threads 4 -crf "$crf" -b:v 0 "$sortie"
    (( $(poids "$sortie") <= 220000 )) && break
  done
  verifier_poids "$sortie" 220000
}

extraire_affiche() {
  local temps=$1 filtre=$2 nom=$3 limite=$4
  "$ffmpeg" -nostdin -v error -y -i "$source_video" -ss "$temps" -vf "$filtre" \
    -frames:v 1 -threads 1 -update 1 "$temp/affiche.png"
  encoder_webp "$temp/affiche.png" "$temp/video/$nom.webp" "$limite"
}

optimiser_photo() {
  local fichier=$1 cle=$2 largeur_source largeur sortie
  # Même correction légère pour toutes les images. Les pixels restent en couleurs.
  magick "$photos/$fichier" -auto-orient -colorspace sRGB -gamma 1.02 -strip "$temp/orientee.png"
  largeur_source=$(magick identify -format '%w' "$temp/orientee.png")
  for largeur in 480 960 1600; do
    (( largeur <= largeur_source )) || continue
    magick "$temp/orientee.png" -resize "${largeur}x>" -strip "$temp/variante.png"
    sortie="$temp/photos/s3-$cle-$largeur"
    encoder_webp "$temp/variante.png" "$sortie.webp" 220000
    encoder_avif "$temp/variante.png" "$sortie.avif"
  done
}

encoder_video galion-1344 null 1600000
encoder_video galion-mobile "$portrait" 900000
extraire_affiche 0 null galion-poster 80000
extraire_affiche 0 "$portrait" galion-poster-mobile 80000
extraire_affiche 7.3 null galion-fin 120000

# Une publication commune ne suffit pas à reconnaître un doublon.
ilyes_medaille='Ilyes - Champion de France 2026.jpg'
ilyes_combat='Ilyes - Combat championnat 2026.jpg'
magick "$photos/$ilyes_medaille" -auto-orient "$temp/ilyes-medaille.png"
magick "$photos/$ilyes_combat" -auto-orient "$temp/ilyes-combat.png"
statut=0
phash=$(magick compare -metric PHASH "$temp/ilyes-medaille.png" "$temp/ilyes-combat.png" null: 2>&1) || statut=$?
if (( statut > 1 )) || [[ ! $phash =~ ^[0-9] ]]; then
  printf 'Comparaison Ilyes impossible : %s\n' "$phash" >&2
  exit 1
fi
printf 'Ilyes, distance PHASH : %s\n' "$phash"
optimiser_photo "$ilyes_medaille" ilyes-medaille-2026
if awk -v distance="${phash%% *}" 'BEGIN { exit !(distance > 0.1) }'; then
  optimiser_photo "$ilyes_combat" ilyes-combat-2026
else
  printf 'Ilyes : source combat écartée (empreinte trop proche).\n'
fi

while IFS='|' read -r fichier cle; do
  optimiser_photo "$fichier" "$cle"
done <<'PHOTOS'
Basile - Championnat national CFJJB.webp|basile-national-cfjjb
Basile - Combat championnat 2026.jpg|basile-combat-2026
Camille - 17 mars 2026.jpg|camille-17-mars-2026
Camille - Master - 01.jpg|camille-master
Camille.43.02.jpeg|camille-43-02
Camille9.jpeg|camille-9
Camille91.jpeg|camille-91
Camille92.jpeg|camille-92
Camille93.jpeg|camille-93
Hadi 23.jpeg|hadi-23
Hadi 24.jpeg|hadi-24
Mehdi - Competition janvier 2026.jpg|mehdi-competition-2026
Momen - Championnat d Europe Lisbonne 2026.jpg|momen-lisbonne-2026
Seif - The Crown - 01.jpg|seif-the-crown-01
Seif - The Crown - 02.jpg|seif-the-crown-02
Z Team - Bilan saison 2025-2026.jpg|zteam-bilan-saison
Z Team - Championnat de France 2025.jpg|zteam-championnat-france
Z Team - Cours feminin - 21 octobre 2026.jpg|zteam-cours-feminin
Z Team - Photo de groupe au Dojo de Paris.jpg|zteam-groupe-dojo
PHOTOS

install -m 644 "$temp"/video/* video/
install -m 644 "$temp"/photos/* assets/img/opt/
