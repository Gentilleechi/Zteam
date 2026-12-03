#!/usr/bin/env bash
# Lance un cycle complet des agents ZTEAM sans intervention (Claude Code en mode non interactif).
# Ne publie jamais : tout reste sur une branche agents/AAAA-MM-JJ, avec un rapport dans rapports/.
set -euo pipefail
cd "$(dirname "$0")/.."

mkdir -p rapports
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Des modifications ne sont pas enregistrées dans git : arrêt pour ne rien écraser." >&2
  exit 1
fi
git checkout main 2>/dev/null || git checkout master

claude -p "Utilise la skill ameliorer-site et exécute un cycle complet, en respectant CLAUDE.md." \
  --permission-mode acceptEdits \
  --allowedTools "Agent,Read,Write,Edit,Glob,Grep,WebFetch,Bash(git:*),Bash(node tests/run.mjs:*),Bash(gh pr:*),Bash(gh issue list:*),Bash(gh run:*),Bash(git push origin agents/:*),Bash(ffmpeg:*),Bash(ffprobe:*),Bash(python3:*),Bash(npx lighthouse:*),Bash(mkdir:*),Bash(ls:*),Bash(du:*),Bash(date:*),mcp__claude_ai_Runway" \
  > "rapports/execution-$(date +%F-%H%M).log" 2>&1

command -v notify-send >/dev/null && notify-send "Agents ZTEAM" "Cycle terminé : voir le dossier rapports/" || true
