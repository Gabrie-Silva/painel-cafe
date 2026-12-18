#!/usr/bin/env bash
# Laço do "ao vivo": o agendamento do GitHub atrasa ou pula rodadas (às vezes horas).
# Por isso cada rodada fica ligada até ~5h40, busca bolsa, dólar e Cocatrel a cada 10 min,
# garante a rodada diária completa depois das 04h30 e, no fim, chama a próxima rodada.
set -u
git config user.name "painel-bot"; git config user.email "painel-bot@users.noreply.github.com"
REPO="${GITHUB_REPOSITORY}"
fim=$(( $(date +%s) + 340*60 ))
brt() { TZ=America/Sao_Paulo date "$@"; }
janela() { local d h; d=$(brt +%u); h=$(brt +%H%M); [ "$d" -le 5 ] && [ "$h" -ge 0400 ] && [ "$h" -lt 2330 ]; }
diaria() {
  # dispara a atualização completa se ainda não houve rodada hoje (a partir das 04h30 de Brasília)
  [ "$(brt +%u)" -le 5 ] && [ "$(brt +%H%M)" -ge 0430 ] || return 0
  local desde; desde=$(brt +%Y-%m-%d)T07:00:00Z
  local n; n=$(gh api "repos/$REPO/actions/workflows/atualizar.yml/runs?created=>=$desde&per_page=5" --jq '.total_count' 2>/dev/null || echo 1)
  if [ "$n" = "0" ]; then gh api -X POST "repos/$REPO/actions/workflows/atualizar.yml/dispatches" -f ref=main && echo "disparou a rodada diária"; fi
}
uma() {
  git fetch -q origin main && git reset -q --hard origin/main
  python -u scripts/fetch.py aovivo cocatrel >/tmp/f.log 2>&1 || { tail -5 /tmp/f.log; return; }
  cp data/aovivo.json docs/aovivo.json
  if ! git diff --quiet data/cocatrel.json; then python scripts/build_data.py && python scripts/build.py; fi
  for f in data/aovivo.json docs/aovivo.json data/cocatrel.json data/cocatrel_pub.json docs/index.html; do [ -e "$f" ] && git add "$f"; done
  git diff --cached --quiet && return
  git commit -qm "Ao vivo $(date -u +%H:%M) UTC"
  for i in 1 2 3; do
    git push -q && { echo "gravou $(date -u +%H:%M)"; return; }
    git pull -q --rebase -X theirs origin main
    if git show --stat HEAD | grep -q docs/index.html; then python scripts/build_data.py && python scripts/build.py && git add docs/index.html && git commit -q --amend --no-edit; fi
    sleep 5
  done
}
while :; do
  if janela; then diaria; uma; fi
  [ $(( $(date +%s) + 600 )) -lt "$fim" ] || break
  janela || [ "$(brt +%H%M)" -ge 0300 -a "$(brt +%H%M)" -lt 0400 -a "$(brt +%u)" -le 5 ] || { echo "fora da janela"; exit 0; }
  sleep 600
done
# ainda dentro da janela: chama a próxima rodada para não depender do agendamento
if janela; then gh api -X POST "repos/$REPO/actions/workflows/aovivo.yml/dispatches" -f ref=main && echo "chamou a próxima rodada"; fi
