#!/usr/bin/env bash
# SSR body smoke test — runs verify-ssr-body.mjs against the real application.
#
# Strategy (in order):
#   1. FAST PATH — if a server is already ready on SSR_PORT (default :5000),
#      reuse it directly.  In Replit validation the Start Application workflow
#      is always running, so no cold boot is needed.
#   2. PORT BUSY — if the port is bound but not yet responding with JSON,
#      wait for the existing server to become ready (mid-restart scenario).
#   3. FRESH START — if the port is completely free, launch "npm run dev"
#      and wait up to ~6.5 min for the readiness endpoint to respond.
#      This covers GitHub Actions where no server is pre-running.
#   4. RACE RECOVERY — if a freshly launched server exits immediately
#      (EADDRINUSE), detect that another process won the port and adopt it.
#
# Readiness probe: /api/cleanbi/report-pdf-status (same as ci-server-harness)
# Clean-up: EXIT trap kills only the server THIS script started.
#
# Usage:
#   bash scripts/ci-ssr-smoke.sh
#   SSR_PORT=5000 bash scripts/ci-ssr-smoke.sh

set -euo pipefail

SSR_PORT="${SSR_PORT:-5000}"
SSR_URL="http://localhost:${SSR_PORT}"
READY_URL="${SSR_URL}/api/cleanbi/report-pdf-status?token=ci-readiness-probe"
SERVER_LOG="/tmp/ci-ssr-smoke-server.log"
SERVER_PID=""

cleanup() {
  if [ -n "$SERVER_PID" ]; then
    pkill -P "$SERVER_PID" 2>/dev/null || true
    kill    "$SERVER_PID" 2>/dev/null || true
    wait    "$SERVER_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT

port_bound() {
  (exec 3<>"/dev/tcp/localhost/${SSR_PORT}") 2>/dev/null \
    && { exec 3>&- 3<&-; return 0; } \
    || return 1
}

check_ready() {
  local body
  body=$(curl -s -m 8 "$READY_URL" 2>/dev/null) || return 1
  case "$body" in "{"*|"["*) return 0 ;; esac
  return 1
}

# ── Fast path: server already warm ──────────────────────────────────────────
if check_ready; then
  echo "[ci-ssr-smoke] Server already ready on :${SSR_PORT} — reusing it."
  BASE="${SSR_URL}" node scripts/verify-ssr-body.mjs
  exit $?
fi

# ── Determine whether to start our own server or adopt an existing one ───────
if port_bound; then
  echo "[ci-ssr-smoke] Port :${SSR_PORT} is bound but not yet ready — waiting for existing server..."
else
  echo "[ci-ssr-smoke] Starting dev server on :${SSR_PORT}..."
  PORT="${SSR_PORT}" npm run dev >"$SERVER_LOG" 2>&1 &
  SERVER_PID=$!
fi

# ── Wait up to ~6.5 minutes for readiness ────────────────────────────────────
# Boot blocks the Node event loop during seeding; the readiness probe can
# time-out repeatedly before the server begins processing requests.
READY=0
for i in $(seq 1 200); do
  if [ -n "$SERVER_PID" ] && ! kill -0 "$SERVER_PID" 2>/dev/null; then
    # Our server exited — check whether EADDRINUSE handed the port to another
    # process (common when Start Application wins a start-up race).
    if port_bound; then
      echo "[ci-ssr-smoke] Our server exited; :${SSR_PORT} now held by another process — adopting it."
      SERVER_PID=""
    else
      echo "[ci-ssr-smoke] Server exited during boot. Log tail:"
      tail -40 "$SERVER_LOG"
      exit 1
    fi
  fi
  if check_ready; then READY=1; break; fi
  sleep 2
done

if [ "$READY" -ne 1 ]; then
  echo "[ci-ssr-smoke] Server never became ready on ${SSR_URL}."
  [ -f "$SERVER_LOG" ] && { echo "Server log tail:"; tail -40 "$SERVER_LOG"; }
  exit 1
fi

# Secondary HTML probe: the JSON API readiness marks the server alive, but
# SSR page routes (DB queries + React rendering) can stay unavailable for
# 10-60 s longer on a cold boot.  Poll an SSR page until it returns HTML.
echo "[ci-ssr-smoke] Waiting for SSR page routes to warm up..."
html_ready=0
for _i in $(seq 1 30); do
  _body=$(curl -sf -m 20 -H "Accept: text/html" "${SSR_URL}/about-us" 2>/dev/null) || true
  case "$_body" in
    *"<"*) html_ready=1; break ;;
  esac
  sleep 3
done
if [ "$html_ready" -eq 1 ]; then
  echo "[ci-ssr-smoke] SSR pages ready."
else
  echo "[ci-ssr-smoke] SSR HTML probe timed out; waiting 20 s extra for SSR routes..."
  sleep 20
fi

echo "[ci-ssr-smoke] Server ready. Running SSR body smoke test..."
BASE="${SSR_URL}" node scripts/verify-ssr-body.mjs
