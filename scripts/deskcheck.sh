#!/usr/bin/env bash
set -euo pipefail

# --- Config (mesmos valores usados em start-foundry.sh na raiz do repo) ---
NODE_BIN="/home/yume/.nvm/versions/node/v22.14.0/bin/node"
FOUNDRY_APP="/media/yume/ssd-1/Foundry/FoundryVTT-Linux-13.348/resources/app"
FOUNDRY_PORT="30000"
FOUNDRY_DATA_PATH="/home/yume/3 - Resources/RPG/Foundry Data Path"
BROWSER_CMD="firefox --new-tab"

# Unico world hoje configurado com "system": "remasters-rpg" em Data/worlds/.
DESKCHECK_WORLD="rem-teste-1802"

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TICKETS_DIR="$REPO_ROOT/tickets"
OPTIONS_JSON="$FOUNDRY_DATA_PATH/Config/options.json"

TICKET_ID=""
WORLD_ID="$DESKCHECK_WORLD"
DO_RESTART=0

usage() {
  cat <<EOF
Uso: $(basename "$0") [opcoes]

Abre o Foundry VTT (subindo o servidor se necessario) direto na mesa de
teste "$DESKCHECK_WORLD" para rodar um desk check manual.

Opcoes:
  --ticket <id>   Imprime o roteiro de desk check de tickets/TICKET-<id>-*.md
                  antes de abrir o navegador (aceita "5" ou "05").
  --world <id>    Usa outro world em vez de "$DESKCHECK_WORLD".
  --restart       Mata o processo Foundry atual (se houver) e sobe de novo
                  do zero. Pede confirmacao antes de matar o processo.
  -h, --help      Mostra esta ajuda.

Exemplos:
  $(basename "$0")
  $(basename "$0") --ticket 05
  $(basename "$0") --world outra-mesa --restart
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --ticket)
      TICKET_ID="${2:-}"
      shift 2
      ;;
    --world)
      WORLD_ID="${2:-}"
      shift 2
      ;;
    --restart)
      DO_RESTART=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Opcao desconhecida: $1" >&2
      usage
      exit 1
      ;;
  esac
done

print_ticket_checklist() {
  local id="$1"
  local padded
  padded=$(printf "%02d" "$id" 2>/dev/null || echo "$id")

  shopt -s nullglob
  local matches=("$TICKETS_DIR"/TICKET-"$padded"-*.md "$TICKETS_DIR"/TICKET-"$id"-*.md)
  shopt -u nullglob
  local file="${matches[0]:-}"

  if [[ -z "$file" ]]; then
    echo "Aviso: nenhum ticket encontrado para id '$id' em $TICKETS_DIR" >&2
    return
  fi

  echo "=============================================="
  echo " Roteiro de desk check: $(basename "$file")"
  echo "=============================================="
  awk '/^### Roteiro de desk check/{flag=1; next} /^### /{flag=0} flag' "$file"
  echo "=============================================="
  echo
}

is_foundry_up() {
  curl -s -o /dev/null --max-time 2 "http://localhost:${FOUNDRY_PORT}/"
}

wait_for_foundry() {
  echo "Aguardando o Foundry subir em localhost:${FOUNDRY_PORT}..."
  for _ in $(seq 1 30); do
    if is_foundry_up; then
      echo "Foundry respondendo."
      return 0
    fi
    sleep 1
  done
  echo "Aviso: Foundry nao respondeu apos 30s, abrindo o navegador mesmo assim." >&2
}

set_active_world() {
  local world="$1"
  if [[ ! -f "$OPTIONS_JSON" ]]; then
    echo "Aviso: nao encontrei $OPTIONS_JSON, pulando pre-ativacao do world." >&2
    return
  fi

  cp "$OPTIONS_JSON" "$OPTIONS_JSON.deskcheck.bak"
  "$NODE_BIN" -e '
    const fs = require("fs");
    const [p, w] = process.argv.slice(1);
    const json = JSON.parse(fs.readFileSync(p, "utf8"));
    json.world = w;
    fs.writeFileSync(p, JSON.stringify(json, null, 2) + "\n");
  ' "$OPTIONS_JSON" "$world"
  echo "options.json atualizado: world='$world' (backup em $OPTIONS_JSON.deskcheck.bak)"
}

launch_foundry() {
  gnome-terminal -- bash -lc "\"$NODE_BIN\" \"$FOUNDRY_APP\" --port=$FOUNDRY_PORT --dataPath=\"$FOUNDRY_DATA_PATH\"; exec bash"
}

restart_foundry_if_requested() {
  local pid
  pid=$(pgrep -f "$FOUNDRY_APP --port=$FOUNDRY_PORT" || true)
  if [[ -z "$pid" ]]; then
    return
  fi

  echo "Processo Foundry encontrado (PID $pid)."
  read -r -p "Confirma matar e reiniciar o Foundry? [y/N] " answer
  if [[ "$answer" =~ ^[Yy]$ ]]; then
    kill "$pid"
    sleep 2
  else
    echo "Cancelado. Prosseguindo sem reiniciar."
  fi
}

main() {
  if [[ -n "$TICKET_ID" ]]; then
    print_ticket_checklist "$TICKET_ID"
  fi

  if [[ "$DO_RESTART" -eq 1 ]]; then
    restart_foundry_if_requested
  fi

  if is_foundry_up; then
    echo "Foundry ja esta rodando em localhost:${FOUNDRY_PORT}."
    echo "Se aparecer a tela de Setup (em vez da tela de Join), clique em 'Launch World' na mesa '$WORLD_ID'."
  else
    set_active_world "$WORLD_ID"
    echo "Subindo o Foundry..."
    launch_foundry
    wait_for_foundry
  fi

  echo "Abrindo o navegador em http://localhost:${FOUNDRY_PORT}/join ..."
  $BROWSER_CMD "http://localhost:${FOUNDRY_PORT}/join" &
}

main
