#!/usr/bin/env bash
# Cycle autonome planifié des agents ZTEAM (Claude Code en mode non interactif) :
# 1) /pipeline : état de la chaîne GitHub, corrections d'échecs et d'incidents
# 2) /ameliorer-site : amélioration du site sur une branche agents/AAAA-MM-JJ
# 3) /publier-site : tests, sécurité, contrôle, PR avec fusion automatique → déploiement continu (cd.yml)
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p rapports
LOG="rapports/execution-$(date +%F-%H%M).log"
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Des modifications ne sont pas enregistrées dans git : arrêt pour ne rien écraser." >&2; exit 1
fi
gh auth status >/dev/null 2>&1 || { echo "gh non connecté : lancer gh auth login" >&2; exit 1; }
git checkout -q main && git pull -q --ff-only origin main

OUTILS="Agent,Read,Write,Edit,Glob,Grep,WebFetch,Skill,\
Bash(git status:*),Bash(git diff:*),Bash(git log:*),Bash(git add:*),Bash(git commit:*),Bash(git checkout:*),Bash(git switch:*),Bash(git branch:*),Bash(git fetch:*),Bash(git pull:*),Bash(git tag -l:*),Bash(git describe:*),Bash(git show:*),\
Bash(git push -u origin agents/:*),Bash(git push origin agents/:*),Bash(git push -u origin ci/:*),Bash(git push origin ci/:*),\
Bash(gh pr:*),Bash(gh run:*),Bash(gh issue:*),Bash(gh release list:*),Bash(gh release view:*),Bash(gh workflow run cd.yml:*),Bash(gh variable set DEPLOIEMENT_AUTO:*),Bash(gh label:*),Bash(gh api repos/Gentilleechi/Zteam/:*),\
Bash(node tests/run.mjs:*),Bash(bash tests/securite.sh:*),Bash(bash scripts/verifier-en-ligne.sh:*),Bash(curl:*),\
Bash(ffmpeg:*),Bash(ffprobe:*),Bash(python3:*),Bash(mkdir:*),Bash(ls:*),Bash(du:*),Bash(date:*),mcp__claude_ai_Runway"

for etape in pipeline ameliorer-site publier-site; do
  echo "===== /$etape — $(date '+%F %T')" >> "$LOG"
  claude -p "Utilise la skill $etape et exécute-la entièrement en autonomie, en respectant CLAUDE.md. Hadi n'est pas là : ne pose aucune question, décide selon les règles, et note dans le rapport ce qui attend Hadi." \
    --permission-mode acceptEdits --allowedTools "$OUTILS" >> "$LOG" 2>&1 || echo "Étape /$etape en échec (voir ci-dessus)" >> "$LOG"
done

command -v notify-send >/dev/null && notify-send "Agents ZTEAM" "Cycle terminé : voir $LOG" || true
