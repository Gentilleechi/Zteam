#!/usr/bin/env bash
# Attend que l'artefact $NOM du run $RUN_ID soit visible dans l'API avant actions/deploy-pages.
# Le 4 déc. 2026, deploy-pages a cherché l'artefact 20 ms après sa finalisation et ne l'a pas trouvé
# (« Found 0 artifact(s) ») : la liste des artefacts n'est pas immédiatement à jour.
# Ne fait jamais échouer le job : au pire, deploy-pages tente quand même et signale l'erreur.
set -uo pipefail
: "${NOM:?}" "${RUN_ID:?}" "${GH_REPO:?}"
for i in $(seq 1 24); do
  if gh api "repos/$GH_REPO/actions/runs/$RUN_ID/artifacts?per_page=100" --jq '.artifacts[].name' 2>/dev/null | grep -qx "$NOM"; then
    echo "Artefact $NOM visible (essai $i)"; sleep 3; exit 0   # petite marge : deploy-pages interroge une autre route
  fi
  sleep 5
done
echo "::warning::Artefact $NOM toujours invisible après 2 min : deploy-pages tente quand même."
