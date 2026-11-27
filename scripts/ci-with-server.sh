#!/usr/bin/env bash
# Generic CI wrapper: ensure the app is serving real JSON on :5000, then run
# the given command against it. Boots the dev server only when nothing is
# listening, and tears down only what it started.
#
# Usage:
#   bash scripts/ci-with-server.sh bash scripts/verify-ssr-blocks.sh
#   bash scripts/ci-with-server.sh node scripts/validate-schema.mjs
#   HARNESS_TAG=ci-image-hygiene bash scripts/ci-with-server.sh node scripts/audit-image-hygiene.mjs
set -u

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <command> [args...]" >&2
  exit 2
fi

HARNESS_TAG="${HARNESS_TAG:-ci-with-server}"
export HARNESS_TAG
. "$(dirname "$0")/ci-server-harness.sh"

ensure_server_ready

# Node.js native fetch() may resolve "localhost" as ::1 (IPv6) while the dev
# server binds only 0.0.0.0 (IPv4), producing "fetch failed" on every URL.
# Export an explicit 127.0.0.1 BASE so validation scripts that honour
# process.env.BASE bypass that IPv6-first lookup entirely.
export BASE="${BASE:-http://127.0.0.1:5000}"

# Secondary HTML-page readiness probe: the JSON API probe in the harness
# marks the server ready as soon as a single API endpoint responds, but
# post-boot DB migrations and SSR route registration can keep HTML pages
# unavailable for 10-30 s longer. Poll a lightweight HTML page (Accept:
# text/html) until it returns actual HTML before releasing to the caller.
html_probe_url="${BASE}/about-us"
harness_log "Waiting for HTML pages to be reachable on ${html_probe_url}..."
html_ready=0
for _i in $(seq 1 30); do
  body=$(curl -sf -m 8 -H "Accept: text/html" "${html_probe_url}" 2>/dev/null) || true
  case "$body" in
    *"<"*) html_ready=1; break ;;
  esac
  sleep 2
done
if [ "$html_ready" -eq 1 ]; then
  harness_log "HTML pages ready — proceeding."
else
  # HTML probe timed out — the server is alive (API readiness passed) but
  # SSR page routes are not yet responding.  Give the event loop more time
  # to finish seeding/migrations before handing off to the validator.
  harness_log "HTML probe timed out; waiting 20 s for SSR routes to warm up..."
  sleep 20
fi

"$@"
exit $?
