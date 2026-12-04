#!/usr/bin/env bash
# Calcule la prochaine version, crée le tag et la release GitHub (nom de ceinture), et écrit tag / precedent
# dans $GITHUB_OUTPUT. Saut : $SAUT (correctif|mineur|majeur) sinon déduit des messages de commit :
# « [majeur] » → majeur, « [mineur] » ou « feat » → mineur, sinon correctif. $TAG_DEMANDE : redéployer un tag existant.
# $EN_LIGNE : version servie avant le déploiement (lue dans version.txt). C'est le point de retour en cas d'échec :
#   après un retour arrière, le site ne sert pas forcément le tag précédent, et revenir à ce tag remettrait
#   la version défectueuse. Repli : le tag qui précède celui qu'on déploie.
# $EXERCICE=true : exercice de retour arrière, on redéploie la version servie et on y revient (rien ne change en ligne).
set -euo pipefail
out() { echo "tag=$1" >> "${GITHUB_OUTPUT:-/dev/stdout}"; echo "precedent=$2" >> "${GITHUB_OUTPUT:-/dev/stdout}"; echo "Version : $1 (point de retour : ${2:-aucun})"; }
# seuls les tags issus de main comptent (un tag posé ailleurs ne doit ni fixer la version ni servir de retour)
avant() { git tag -l 'v*' --merged origin/main --sort=-v:refname | awk -v t="$1" 'f{print;exit} $0==t{f=1}'; }
# tag valide, issu de main (refuse tout texte inattendu lu sur le site)
tag_valide() { [[ "$1" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] && git rev-parse -q --verify "refs/tags/$1" >/dev/null && git merge-base --is-ancestor "$1" origin/main; }
# point de retour pour le déploiement de $1 ; $2 = repli
retour() {
  local s=${EN_LIGNE:-}
  if tag_valide "$s" && { [ "$s" != "$1" ] || [ "${EXERCICE:-}" = true ]; }; then echo "$s"; else echo "$2"; fi
}
git fetch -q --tags --force

if [ "${EXERCICE:-}" = true ]; then
  tag_valide "${EN_LIGNE:-}" || { echo "Exercice impossible : version servie inconnue (« ${EN_LIGNE:-} »)"; exit 1; }
  echo "Exercice de retour arrière : on redéploie $EN_LIGNE puis on y revient."
  out "$EN_LIGNE" "$EN_LIGNE"; exit 0
fi
if [ -n "${TAG_DEMANDE:-}" ]; then
  git rev-parse -q --verify "refs/tags/$TAG_DEMANDE" >/dev/null || { echo "Version inconnue : $TAG_DEMANDE"; exit 1; }
  git merge-base --is-ancestor "$TAG_DEMANDE" origin/main || { echo "Refus : $TAG_DEMANDE n'est pas issue de main"; exit 1; }
  out "$TAG_DEMANDE" "$(retour "$TAG_DEMANDE" "$(avant "$TAG_DEMANDE")")"; exit 0
fi
deja=$(git tag --points-at HEAD -l 'v*' --sort=-v:refname | head -1)
if [ -n "$deja" ]; then
  [ -n "${SAUT:-}" ] && echo "Note : HEAD porte déjà $deja, saut « $SAUT » ignoré (rien de nouveau à publier)."
  # release manquante (échec précédent après le push du tag) : on la crée
  gh release view "$deja" >/dev/null 2>&1 || gh release create "$deja" --title "$(git tag -l --format='%(contents:subject)' "$deja")" --generate-notes --verify-tag --latest
  out "$deja" "$(retour "$deja" "$(avant "$deja")")"; exit 0
fi

prev=$(git tag -l 'v*' --merged HEAD --sort=-v:refname | head -1)
IFS=. read -r MA MI PA <<< "${prev#v}"; MA=${MA:-0}; MI=${MI:-0}; PA=${PA:-0}
saut=${SAUT:-}
if [ -z "$saut" ]; then
  msgs=$(git log --format='%s%n%b' ${prev:+$prev..}HEAD)
  if grep -qiE '\[majeur\]|BREAKING CHANGE' <<< "$msgs"; then saut=majeur
  elif grep -qiE '\[mineur\]|^feat' <<< "$msgs"; then saut=mineur
  else saut=correctif; fi
fi
case "$saut" in
  majeur) MA=$((MA+1)); MI=0; PA=0 ;;
  mineur) MI=$((MI+1)); PA=0 ;;
  *)      PA=$((PA+1)) ;;
esac
[ "$MA" -lt 1 ] && MA=1
CEINTURES=(blanche bleue violette marron noire)
ceinture=${CEINTURES[$((MA-1))]:-noire}
degre=""; [ "$MI" -eq 1 ] && degre=" · 1er degré"; [ "$MI" -gt 1 ] && degre=" · ${MI}e degré"
tag="v$MA.$MI.$PA"; titre="ZTEAM $tag · Ceinture $ceinture$degre"

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git tag -a "$tag" -m "$titre"
git push -q origin "$tag"
gh release create "$tag" --title "$titre" --generate-notes --verify-tag --latest
out "$tag" "$(retour "$tag" "$prev")"
