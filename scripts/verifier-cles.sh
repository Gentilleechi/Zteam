#!/usr/bin/env bash
# Contrôle quotidien des clés GitHub des agents ZTEAM (minuteur scripts/systemd/zteam-cles.timer, agent « cles »).
#  a) la GitHub App produit-elle un jeton valide, limité au dépôt ? (sinon : notification + issue)
#  b) tant que l'ancien jeton fine-grained (~/.config/zteam/token) existe : son échéance ; à partir de J-7,
#     notification + issue assignée à Hadi (renouveler, ou le supprimer si l'App fonctionne)
#  c) rapport rapports/cles-AAAA-MM-JJ.log, seulement s'il s'est passé quelque chose.
# Aucun secret n'est jamais affiché, journalisé ni écrit dans une issue.
#
# Tests (rien n'est envoyé) : ZTEAM_SIMULATION=1 affiche les actions au lieu de les faire ;
#   ZTEAM_TEST_MAINTENANT="2027-02-25 09:00" force la date du jour ; ZTEAM_TEST_ECHEANCE="2027-03-04 13:31:00 +0100"
#   force l'échéance lue ; ZTEAM_API pointe vers un faux serveur ; ZTEAM_CLE / ZTEAM_APP_DIR vers d'autres fichiers.
set -uo pipefail
cd "$(dirname "$0")/.."

DEPOT="${ZTEAM_DEPOT:-Gentilleechi/Zteam}"
PROPRIO="${DEPOT%/*}"
API="${ZTEAM_API:-https://api.github.com}"
ANCIEN="${ZTEAM_CLE:-$HOME/.config/zteam/token}"
SEUIL="${ZTEAM_ALERTE_JOURS:-7}"
SIMULATION="${ZTEAM_SIMULATION:-}"
LIEN_JETONS="https://github.com/settings/personal-access-tokens"
if [ -n "${ZTEAM_TEST_MAINTENANT:-}" ]; then MAINTENANT=$(date -d "$ZTEAM_TEST_MAINTENANT" +%s) || exit 2; else MAINTENANT=$(date +%s); fi
JOUR=$(date -d "@$MAINTENANT" +%F)
RAPPORT="rapports/cles-$JOUR.log"

evenements=()   # « titre|détail » : un titre d'issue stable par sujet (pas de doublon d'un jour à l'autre)
evenement() { evenements+=("$1|$2"); }

# Réseau coupé : on ne conclut rien (le minuteur rattrapera le contrôle)
if [ -z "${ZTEAM_TEST_ECHEANCE:-}" ] && ! curl -s -o /dev/null --max-time 20 "$API/zen"; then
  echo "GitHub injoignable : contrôle reporté."; exit 0
fi

# --- a) GitHub App -------------------------------------------------------------------------------------
APP=absente; JETON_APP=""
if bash scripts/jeton-app.sh --configuree; then
  if sortie=$(bash scripts/jeton-app.sh --tester 2>&1); then
    APP=ok
    JETON_APP=$(bash scripts/jeton-app.sh 2>/dev/null || true)
    grep -q '^ATTENTION' <<< "$sortie" && evenement "Clés des agents : App installée sur trop de dépôts" "$(grep '^ATTENTION' <<< "$sortie")
Corriger sur https://github.com/settings/installations : « Only select repositories » → ${DEPOT#*/}."
  else
    APP=ko
    evenement "Clés des agents : la GitHub App ne fournit plus de jeton" "Le contrôle quotidien de l'App a échoué : $(head -c 300 <<< "$sortie")
Les agents s'arrêteront au prochain cycle. Vérifier l'App et son installation sur https://github.com/settings/installations ;
si la clé privée a été supprimée ou perdue, relancer : bash scripts/creer-app-github.sh (après avoir retiré ~/.config/zteam/app/cle-privee.pem et app_id)."
  fi
elif [ -d "${ZTEAM_APP_DIR:-$HOME/.config/zteam/app}" ] && [ -n "$(ls -A "${ZTEAM_APP_DIR:-$HOME/.config/zteam/app}" 2>/dev/null)" ]; then
  APP=ko
  evenement "Clés des agents : configuration de la GitHub App incomplète" "Il manque app_id, cle-privee.pem ou installation_id dans ~/.config/zteam/app.
Relancer : bash scripts/creer-app-github.sh (il reprend là où il s'est arrêté)."
fi

# --- b) Ancien jeton fine-grained -----------------------------------------------------------------------
JETON_ANCIEN=""
if [ -r "$ANCIEN" ]; then
  if [ -n "${ZTEAM_TEST_ECHEANCE:-}" ]; then
    code=200; echeance="$ZTEAM_TEST_ECHEANCE"
  else
    # le jeton passe par stdin (--config -), jamais dans la ligne de commande
    entetes=$(printf 'header = "Authorization: Bearer %s"\n' "$(tr -d '[:space:]' < "$ANCIEN")" \
              | curl -sSI --max-time 20 --config - "$API/" 2>/dev/null || true)
    code=$(sed -n '1s/^HTTP\/[0-9.]* \([0-9]*\).*/\1/p' <<< "$entetes")
    echeance=$(tr -d '\r' <<< "$entetes" | sed -n 's/^[Gg]ithub-[Aa]uthentication-[Tt]oken-[Ee]xpiration: *//p' | head -1)
  fi
  if [ "$code" = 401 ]; then
    if [ "$APP" = ok ]; then
      evenement "Clés des agents : ancien jeton expiré ou révoqué" "L'ancien jeton fine-grained est refusé par GitHub. L'App fonctionne : supprimer le fichier inutile avec rm ~/.config/zteam/token (et le jeton sur $LIEN_JETONS s'il y figure encore)."
    else
      evenement "Clés des agents : ancien jeton expiré ou révoqué" "L'ancien jeton fine-grained est refusé par GitHub et la GitHub App n'est pas opérationnelle : les agents ne peuvent plus travailler.
Solution durable (2 clics) : bash scripts/creer-app-github.sh. Sinon, régénérer le jeton sur $LIEN_JETONS et recopier la nouvelle valeur dans ~/.config/zteam/token."
    fi
  elif [ "$code" = 200 ]; then
    JETON_ANCIEN=$(tr -d '[:space:]' < "$ANCIEN")
    if [ -n "$echeance" ] && fin=$(date -d "$echeance" +%s 2>/dev/null); then
      jours=$(( ( $(date -d "$(date -d "@$fin" +%F)" +%s) - $(date -d "$JOUR" +%s) ) / 86400 ))
      quand="le $(date -d "@$fin" '+%d/%m/%Y à %H:%M') (dans $jours jour(s))"
      if [ "$jours" -le "$SEUIL" ]; then
        if [ "$APP" = ok ]; then
          evenement "Clés des agents : supprimer l'ancien jeton (échéance proche)" "L'ancien jeton fine-grained des agents expire $quand.
La GitHub App fonctionne et le remplace : inutile de le renouveler. Le supprimer sur $LIEN_JETONS (bouton Delete), puis : rm ~/.config/zteam/token"
        else
          evenement "Clés des agents : l'ancien jeton expire bientôt" "Le jeton fine-grained des agents expire $quand. Sans lui, les agents s'arrêteront.
Solution durable, sans échéance (2 clics) : bash scripts/creer-app-github.sh
Sinon : le régénérer sur $LIEN_JETONS (bouton Regenerate token) et recopier la nouvelle valeur dans ~/.config/zteam/token."
        fi
      fi
    fi
  else
    echo "Échéance de l'ancien jeton illisible (réponse HTTP ${code:-aucune}) : contrôle reporté."
  fi
elif [ "$APP" != ok ]; then
  evenement "Clés des agents : aucune clé GitHub utilisable" "Ni GitHub App opérationnelle ni ancien jeton : les agents ne peuvent pas travailler. Créer l'App : bash scripts/creer-app-github.sh"
fi

# --- c) Actions ------------------------------------------------------------------------------------------
[ ${#evenements[@]} -eq 0 ] && { echo "Clés OK (App : $APP ; ancien jeton : $([ -r "$ANCIEN" ] && echo présent || echo absent))."; exit 0; }

mkdir -p rapports
JETON_GH="${JETON_APP:-$JETON_ANCIEN}"
for e in "${evenements[@]}"; do
  titre=${e%%|*}; detail=${e#*|}
  ligne="$(date -d "@$MAINTENANT" '+%F %T') $titre"
  if [ -n "$SIMULATION" ]; then
    echo "[simulation] rapport $RAPPORT : $ligne"
    echo "[simulation] notification : $titre"
    echo "[simulation] issue (assignée à $PROPRIO, label cles) : $titre"
    echo "$detail" | sed 's/^/[simulation]   /'
    continue
  fi
  { echo "$ligne"; echo "$detail" | sed 's/^/    /'; } >> "$RAPPORT"
  command -v notify-send >/dev/null && notify-send -u critical "Clés GitHub ZTEAM" "$titre" 2>/dev/null || true
  if [ -n "$JETON_GH" ]; then
    export GH_TOKEN="$JETON_GH"
    deja=$(gh issue list -R "$DEPOT" --state open --label cles -L 100 --json title --jq '.[].title' 2>/dev/null | grep -cxF "$titre" || true)
    if [ "${deja:-0}" -eq 0 ]; then
      gh label create cles -R "$DEPOT" --color 5319E7 --description "Clés GitHub des agents" >/dev/null 2>&1 || true
      corps=$(printf '%s\n\n---\nDétecté le %s par `scripts/verifier-cles.sh` (agent `cles`). Journal sur le PC : `%s`.\n' "$detail" "$JOUR" "$RAPPORT")
      if gh issue create -R "$DEPOT" --title "$titre" --label cles --assignee "$PROPRIO" --body "$corps" >> "$RAPPORT" 2>&1; then
        echo "    issue créée" >> "$RAPPORT"
      else
        echo "    issue NON créée (voir ci-dessus)" >> "$RAPPORT"
      fi
    else
      echo "    issue déjà ouverte" >> "$RAPPORT"
    fi
  else
    echo "    aucune clé valide pour ouvrir une issue : notification locale seulement" >> "$RAPPORT"
  fi
done
[ -n "$SIMULATION" ] && echo "${#evenements[@]} événement(s) (simulation : rien envoyé)" || echo "${#evenements[@]} événement(s) : voir $RAPPORT"
