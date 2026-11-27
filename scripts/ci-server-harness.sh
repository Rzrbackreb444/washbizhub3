#!/usr/bin/env bash
# Shared CI harness for server-dependent regression scripts.
#
# Source this file, then call `ensure_server_ready` before hitting
# http://localhost:5000. It implements the lifecycle rules proven out by
# scripts/ci-quick-look-fulfillment.sh:
#
#  - If something already listens on :5000 (e.g. the "Start application"
#    workflow, possibly still booting), NEVER start a second server and NEVER
#    kill the existing one — just wait for it to become ready.
#  - Only if nothing is listening do we boot our own dev server, and we only
#    tear down the process we started (EXIT trap installed here).
#  - "Ready" means the real API answers with JSON — GET / answers with a
#    2-byte boot banner mid-startup, so plain HTTP 200 is NOT enough.
#
# Overridable environment:
#   BASE_URL    (default http://localhost:5000)
#   READY_URL   (default $BASE_URL/api/cleanbi/report-pdf-status?token=ci-readiness-probe)
#   HARNESS_TAG (log prefix, default "ci-harness")

BASE_URL="${BASE_URL:-http://localhost:5000}"
READY_URL="${READY_URL:-$BASE_URL/api/cleanbi/report-pdf-status?token=ci-readiness-probe}"
HARNESS_TAG="${HARNESS_TAG:-ci-harness}"
HARNESS_HOST="localhost"
HARNESS_PORT="5000"
HARNESS_STARTED_PID=""
HARNESS_SERVER_LOG="/tmp/${HARNESS_TAG}-server.log"

harness_log() { echo "[${HARNESS_TAG}] $*"; }

harness_port_bound() {
  (exec 3<>"/dev/tcp/${HARNESS_HOST}/${HARNESS_PORT}") 2>/dev/null && { exec 3>&- 3<&-; return 0; }
  return 1
}

harness_is_ready() {
  # Ready only when the API under test responds with JSON (not a
  # readiness-gate 503 or mid-boot banner text).
  local body
  body=$(curl -s -m 5 "$READY_URL" 2>/dev/null) || return 1
  case "$body" in
    "{"*) return 0 ;;
    "["*) return 0 ;;
    *) return 1 ;;
  esac
}

harness_cleanup() {
  if [ -n "$HARNESS_STARTED_PID" ]; then
    pkill -P "$HARNESS_STARTED_PID" 2>/dev/null
    kill "$HARNESS_STARTED_PID" 2>/dev/null
    wait "$HARNESS_STARTED_PID" 2>/dev/null
  fi
}
trap harness_cleanup EXIT

# Boots the dev server if needed and blocks until it is stable-ready.
# Returns 0 when ready; exits 1 on boot failure / timeout.
ensure_server_ready() {
  if ! harness_port_bound; then
    # Nothing listening — give a concurrently-launching workflow a short grace
    # window to bind first, so we never race it for the port.
    sleep 3
    if ! harness_port_bound; then
      harness_log "Nothing on :${HARNESS_PORT} — starting dev server..."
      npm run dev >"$HARNESS_SERVER_LOG" 2>&1 &
      HARNESS_STARTED_PID=$!
    else
      harness_log "Another process bound :${HARNESS_PORT} — waiting for it."
    fi
  else
    harness_log "Reusing server already on :${HARNESS_PORT}."
  fi

  # Wait up to ~3 minutes for readiness (boot can block the event loop).
  local ready=0 i
  for i in $(seq 1 90); do
    if harness_is_ready; then ready=1; break; fi
    if [ -n "$HARNESS_STARTED_PID" ] && ! kill -0 "$HARNESS_STARTED_PID" 2>/dev/null; then
      if harness_port_bound; then
        # Our server lost the port race — another process (e.g. the Start
        # application workflow) already owns :${HARNESS_PORT}. Treat this
        # identically to the "reuse existing server" path: clear our PID so
        # the EXIT trap doesn't try to kill the winner, then keep waiting.
        harness_log "Our server lost port race — reusing winner on :${HARNESS_PORT}."
        HARNESS_STARTED_PID=""
      else
        harness_log "Dev server exited during boot. Log tail:"
        tail -40 "$HARNESS_SERVER_LOG"
        exit 1
      fi
    fi
    sleep 2
  done

  if [ "$ready" -ne 1 ]; then
    harness_log "Server never became ready on $BASE_URL"
    [ -n "$HARNESS_STARTED_PID" ] && tail -40 "$HARNESS_SERVER_LOG"
    exit 1
  fi

  # Belt-and-braces: require two consecutive ready probes so the caller never
  # runs against a server that answered once mid-boot.
  sleep 1
  if ! harness_is_ready; then
    harness_log "Readiness flapped; waiting again..."
    for i in $(seq 1 30); do
      if harness_is_ready; then break; fi
      sleep 2
    done
    harness_is_ready || { harness_log "Server not stable-ready."; exit 1; }
  fi
  return 0
}
