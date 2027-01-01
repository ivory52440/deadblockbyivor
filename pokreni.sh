#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
PORT=8766

if python3 -c "import socket; s=socket.socket(); s.settimeout(0.4); s.connect(('127.0.0.1', $PORT)); s.close()" 2>/dev/null; then
  echo "DEAD BLOCK već radi na http://127.0.0.1:$PORT"
  xdg-open "http://127.0.0.1:$PORT" >/dev/null 2>&1 || firefox "http://127.0.0.1:$PORT" >/dev/null 2>&1 &
  exit 0
fi

python3 server.py "$PORT" &
SERVER_PID=$!
sleep 0.5
xdg-open "http://127.0.0.1:$PORT" >/dev/null 2>&1 || firefox "http://127.0.0.1:$PORT" >/dev/null 2>&1 &
wait "$SERVER_PID"
