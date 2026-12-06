#!/usr/bin/env bash
# Envoie le site assemblé (fichiers publics uniquement) vers l'hébergement OVH en SFTP, dans le dossier distant
# OVH_DOSSIER (www par défaut), SANS JAMAIS RIEN SUPPRIMER sur le serveur : seuls les fichiers nouveaux ou modifiés
# sont envoyés (lftp mirror sans --delete).
#
# Usage : envoyer-ovh.sh <dossier du site>     (le contenu de l'artefact Pages ou de site-vX.Y.Z.tar, extrait)
# Variables :
#   OVH_HOTE, OVH_UTILISATEUR, OVH_MOT_DE_PASSE   secrets (jamais affichés)
#   OVH_EMPREINTE   empreinte(s) SHA256 de la clé du serveur SFTP, séparées par des espaces (obligatoire)
#                   obtenue avec : ssh-keyscan <serveur> 2>/dev/null | ssh-keygen -lf -
#   OVH_PORT        port SFTP (22 par défaut)
#   OVH_DOSSIER     dossier distant (www par défaut) ; il doit déjà exister
#   ESSAI           true = mode test : connexion et vérification de l'empreinte, liste de ce qui serait envoyé, rien n'est écrit
set -euo pipefail
set +x   # jamais de trace : elle afficherait les secrets

SITE=${1:?Usage : envoyer-ovh.sh <dossier du site>}
PORT=${OVH_PORT:-22}
DOSSIER=${OVH_DOSSIER:-www}
ESSAI=${ESSAI:-true}
erreur() { echo "::error::$*" >&2; exit 1; }

for v in OVH_HOTE OVH_UTILISATEUR OVH_MOT_DE_PASSE OVH_EMPREINTE; do
  [ -n "${!v:-}" ] || erreur "$v manquant (secret ou variable du dépôt)."
done
[[ "$PORT" =~ ^[0-9]+$ ]] || erreur "OVH_PORT invalide."
[[ "$DOSSIER" =~ ^[A-Za-z0-9._/-]+$ && "$DOSSIER" != *..* ]] || erreur "OVH_DOSSIER invalide."

# 1. Le dossier ne contient que les fichiers publics assemblés par scripts/construire.sh
#    (ni scripts, ni tests, ni rapports, ni dossiers de travail).
[ -f "$SITE/index.html" ] && [ -f "$SITE/version.txt" ] || erreur "$SITE ne ressemble pas au site assemblé (index.html ou version.txt absent)."
shopt -s dotglob nullglob
for e in "$SITE"/*; do
  case "$(basename "$e")" in
    index.html|css|js|video|media|assets|club|professeurs|champions|tarifs|planning|sitemap.xml|robots.txt|version.txt|CNAME|.nojekyll) ;;
    *) erreur "Élément inattendu dans le site à envoyer : $(basename "$e") (seuls les fichiers publics sont autorisés)." ;;
  esac
done
shopt -u dotglob nullglob
VERSION=$(tr -d '[:space:]' < "$SITE/version.txt")
echo "Site à envoyer : $VERSION ($(du -sh "$SITE" | cut -f1), $(find "$SITE" -type f | wc -l) fichiers)"

TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT

# 2. Empreinte du serveur : on n'accepte que la ou les clés dont l'empreinte SHA256 est épinglée dans OVH_EMPREINTE.
ssh-keyscan -p "$PORT" -T 20 "$OVH_HOTE" > "$TMP/scan" 2>/dev/null || true
[ -s "$TMP/scan" ] || erreur "Serveur SFTP injoignable (aucune clé reçue)."
: > "$TMP/known_hosts"; vues=""
while IFS= read -r ligne; do
  [[ -z "$ligne" || "$ligne" == \#* ]] && continue
  fp=$(ssh-keygen -lf - <<< "$ligne" 2>/dev/null | awk '{print $2}') || continue
  vues="$vues $fp"
  for attendu in $OVH_EMPREINTE; do
    [ "$fp" = "SHA256:${attendu#SHA256:}" ] && echo "$ligne" >> "$TMP/known_hosts"
  done
done < "$TMP/scan"
if [ ! -s "$TMP/known_hosts" ]; then
  echo "Empreintes présentées par le serveur :$vues" >&2
  erreur "Aucune empreinte du serveur ne correspond à OVH_EMPREINTE : envoi refusé (serveur changé ou interception)."
fi
echo "Empreinte du serveur SFTP vérifiée."

# 3. Envoi (ou simulation). ssh refuse toute clé absente de known_hosts ; le mot de passe passe par l'environnement.
export LFTP_PASSWORD="$OVH_MOT_DE_PASSE"
SSH="ssh -a -x -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$TMP/known_hosts -o GlobalKnownHostsFile=/dev/null -o PubkeyAuthentication=no -o PreferredAuthentications=password,keyboard-interactive -o ConnectTimeout=30"
MIROIR="mirror --reverse --no-perms --no-umask --parallel=4 --verbose=1"
if [ "$ESSAI" = true ]; then
  echo "MODE TEST : rien ne sera écrit sur le serveur. Fichiers qui seraient envoyés :"
  MIROIR="$MIROIR --dry-run"
  APRES=""
else
  APRES="get version.txt -o $TMP/version-distante.txt"
fi
# --delete n'est jamais utilisé : aucun fichier du serveur n'est supprimé.
# La sortie de lftp est filtrée : l'adresse du serveur, l'identifiant et le mot de passe n'apparaissent jamais.
masquer() {
  awk 'BEGIN { s[1]=ENVIRON["OVH_MOT_DE_PASSE"]; s[2]=ENVIRON["OVH_HOTE"]; s[3]=ENVIRON["OVH_UTILISATEUR"] }
       { for (k=1; k<=3; k++) if (s[k] != "") while ((i=index($0, s[k])) > 0) $0 = substr($0,1,i-1) "***" substr($0,i+length(s[k])); print; fflush() }'
}
lftp -p "$PORT" -u "$OVH_UTILISATEUR" --env-password "sftp://$OVH_HOTE" <<EOF 2>&1 | masquer
set cmd:fail-exit yes
set net:max-retries 2
set net:timeout 30
set sftp:auto-confirm no
set sftp:connect-program "$SSH"
cd "$DOSSIER"
$MIROIR "$SITE" .
$APRES
EOF

if [ "$ESSAI" = true ]; then
  echo "Mode test terminé : connexion, empreinte et dossier $DOSSIER vérifiés, rien n'a été modifié."
else
  [ "$(tr -d '[:space:]' < "$TMP/version-distante.txt" 2>/dev/null)" = "$VERSION" ] \
    || erreur "Envoi terminé mais version.txt sur le serveur ne correspond pas à $VERSION."
  echo "Envoi terminé et vérifié : $VERSION est sur le serveur OVH ($DOSSIER)."
fi
