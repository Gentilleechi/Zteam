#!/usr/bin/env bash
# Jeton GitHub des agents ZTEAM, fourni par la GitHub App « ZTEAM agents » (créée par scripts/creer-app-github.sh).
# Un jeton d'installation vaut 1 h et se régénère tout seul : plus d'échéance à surveiller.
#
# Usage :
#   bash scripts/jeton-app.sh                    jeton d'installation sur stdout (réutilisé s'il lui reste ≥ 10 min)
#   bash scripts/jeton-app.sh --neuf             force un nouveau jeton
#   bash scripts/jeton-app.sh --configuree       code 0 si l'App est configurée (app_id, clé, installation), rien d'affiché
#   bash scripts/jeton-app.sh --jwt              JWT de l'App (10 min max), pour les appels /app/... (installation, contrôle)
#   bash scripts/jeton-app.sh --tester           vérifie qu'un jeton est obtenu et qu'il donne accès au seul dépôt Zteam
#   bash scripts/jeton-app.sh --git-credential get   assistant d'identification git (lit la requête sur stdin)
#
# Variables : ZTEAM_APP_DIR (défaut ~/.config/zteam/app), ZTEAM_DEPOT (défaut Gentilleechi/Zteam),
#             ZTEAM_JETON_MARGE (secondes de validité restante exigées pour réutiliser le jeton en cache, défaut 600),
#             ZTEAM_API (défaut https://api.github.com, pour les tests).
# Fichiers lus dans ZTEAM_APP_DIR (dossier 700, fichiers 600, jamais dans le dépôt) :
#   app_id, installation_id, cle-privee.pem ; jeton.cache est écrit ici (expiration + jeton).
# Aucun secret n'est jamais écrit sur stderr ni dans un journal.
set -euo pipefail
umask 077

DIR="${ZTEAM_APP_DIR:-$HOME/.config/zteam/app}"
DEPOT="${ZTEAM_DEPOT:-Gentilleechi/Zteam}"
API="${ZTEAM_API:-https://api.github.com}"
MARGE="${ZTEAM_JETON_MARGE:-600}"

erreur() { echo "jeton-app : $*" >&2; exit 1; }
lire() { [ -s "$DIR/$1" ] || return 1; tr -d '[:space:]' < "$DIR/$1"; }
b64url() { openssl base64 -A | tr '+/' '-_' | tr -d '='; }

configuree() { [ -s "$DIR/app_id" ] && [ -s "$DIR/cle-privee.pem" ] && [ -s "$DIR/installation_id" ]; }

jwt() {
  local app_id maintenant entete charge signature
  app_id=$(lire app_id) || erreur "app_id absent de $DIR (lancer scripts/creer-app-github.sh)"
  [[ "$app_id" =~ ^[0-9]+$ ]] || erreur "app_id invalide dans $DIR"
  [ -r "$DIR/cle-privee.pem" ] || erreur "clé privée absente de $DIR"
  maintenant=$(date +%s)
  entete=$(printf '{"alg":"RS256","typ":"JWT"}' | b64url)
  # iat 60 s dans le passé (horloges décalées), exp à 9 min (GitHub refuse au-delà de 10 min)
  charge=$(printf '{"iat":%d,"exp":%d,"iss":"%s"}' $((maintenant - 60)) $((maintenant + 540)) "$app_id" | b64url)
  signature=$(printf '%s.%s' "$entete" "$charge" | openssl dgst -sha256 -sign "$DIR/cle-privee.pem" -binary | b64url) \
    || erreur "signature impossible (clé privée illisible ?)"
  printf '%s.%s.%s' "$entete" "$charge" "$signature"
}

# Appel API authentifié : le secret passe par stdin (--config -), jamais dans la ligne de commande (visible dans ps).
# $1 = secret, $2 = méthode, $3 = chemin, $4 = corps JSON (facultatif). Écrit le corps de la réponse, code HTTP en dernière ligne.
appel() {
  local secret="$1" methode="$2" chemin="$3" corps="${4:-}"
  {
    printf 'header = "Authorization: Bearer %s"\n' "$secret"
    printf 'header = "Accept: application/vnd.github+json"\n'
    printf 'header = "X-GitHub-Api-Version: 2022-11-28"\n'
  } | curl -sS --max-time 30 --config - -X "$methode" ${corps:+--data "$corps"} \
         -w '\n%{http_code}' "$API$chemin"
}

nouveau_jeton() {
  local inst rep code corps jeton expire nom
  inst=$(lire installation_id) || erreur "installation_id absent de $DIR (installer l'App : scripts/creer-app-github.sh)"
  [[ "$inst" =~ ^[0-9]+$ ]] || erreur "installation_id invalide dans $DIR"
  nom="${DEPOT#*/}"
  rep=$(appel "$(jwt)" POST "/app/installations/$inst/access_tokens" "{\"repositories\":[\"$nom\"]}") \
    || erreur "GitHub injoignable"
  code=${rep##*$'\n'}; corps=${rep%$'\n'*}
  [ "$code" = 201 ] || erreur "GitHub refuse le jeton d'installation (HTTP $code : $(jq -r '.message? // empty' <<< "$corps" 2>/dev/null | head -c 200))"
  jeton=$(jq -r '.token // empty' <<< "$corps"); expire=$(jq -r '.expires_at // empty' <<< "$corps")
  [ -n "$jeton" ] && [ -n "$expire" ] || erreur "réponse de GitHub inattendue"
  expire=$(date -d "$expire" +%s) || erreur "date d'expiration illisible"
  # cache atomique, lisible par Hadi seul
  printf '%s %s\n' "$expire" "$jeton" > "$DIR/jeton.cache.$$" && mv -f "$DIR/jeton.cache.$$" "$DIR/jeton.cache"
  printf '%s' "$jeton"
}

jeton() {
  local exp jet
  if [ "${1:-}" != neuf ] && [ -s "$DIR/jeton.cache" ] && read -r exp jet < "$DIR/jeton.cache" \
     && [[ "$exp" =~ ^[0-9]+$ ]] && [ $((exp - $(date +%s))) -ge "$MARGE" ] && [ -n "$jet" ]; then
    printf '%s' "$jet"
  else
    nouveau_jeton
  fi
}

tester() {
  local jet rep code corps noms n
  jet=$(jeton neuf) || exit 1
  rep=$(appel "$jet" GET "/installation/repositories?per_page=100") || erreur "GitHub injoignable"
  code=${rep##*$'\n'}; corps=${rep%$'\n'*}
  [ "$code" = 200 ] || erreur "le jeton de l'App est refusé (HTTP $code)"
  noms=$(jq -r '.repositories[].full_name' <<< "$corps"); n=$(jq -r '.total_count' <<< "$corps")
  grep -qxF "$DEPOT" <<< "$noms" || erreur "l'App n'a pas accès à $DEPOT (installation à compléter)"
  echo "OK : jeton d'installation valide, accès à $DEPOT"
  [ "$n" = 1 ] || echo "ATTENTION : l'App est installée sur $n dépôts ; elle ne devrait l'être que sur $DEPOT (le jeton, lui, est limité à $DEPOT)."
}

git_credential() {
  # Protocole git-credential : on ne répond qu'à « get » pour github.com ; « store » et « erase » sont ignorés.
  [ "${1:-}" = get ] || { cat > /dev/null; exit 0; }
  local ligne hote=""
  while IFS= read -r ligne && [ -n "$ligne" ]; do
    case "$ligne" in host=*) hote=${ligne#host=} ;; esac
  done
  [ "$hote" = github.com ] || exit 0
  local jet; jet=$(jeton) || exit 1
  printf 'username=x-access-token\npassword=%s\n' "$jet"
}

command -v openssl >/dev/null || erreur "openssl manquant"
case "${1:-}" in
  "")               command -v jq >/dev/null || erreur "jq manquant"; jeton ;;
  --neuf)           command -v jq >/dev/null || erreur "jq manquant"; jeton neuf ;;
  --configuree)     configuree ;;
  --jwt)            jwt ;;
  --tester)         command -v jq >/dev/null || erreur "jq manquant"; tester ;;
  --git-credential) git_credential "${2:-}" ;;
  *)                sed -n '2,20p' "$0" >&2; exit 2 ;;
esac
