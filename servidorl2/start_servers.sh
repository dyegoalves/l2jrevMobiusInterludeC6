#!/bin/bash
# Sobe LoginServer e GameServer no mesmo container e encerra os dois juntos.
set -uo pipefail

APP_DIR=${APP_DIR:-/app/servidorl2}

mkdir -p "$APP_DIR/game/log" "$APP_DIR/login/log"

(cd "$APP_DIR/login" && exec bash ./LoginServerTask.sh) &
login_pid=$!

(cd "$APP_DIR/game" && exec bash ./GameServerTask.sh) &
game_pid=$!

stop() {
    kill "$login_pid" "$game_pid" 2>/dev/null
}
trap stop TERM INT

# Se um dos servidores cair, derruba o outro; o compose reinicia o container.
wait -n "$login_pid" "$game_pid"
status=$?
stop
wait
exit "$status"
