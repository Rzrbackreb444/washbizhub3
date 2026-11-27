#!/usr/bin/env bash
# Verify that ZIP, city, and for-sale-city laundromat pages return non-empty
# SSR body blocks. Delegates to verify-ssr-blocks.mjs (uses ci-fetch.mjs to
# handle the Clerk dev-handshake redirect).
#
# Usage (via ci-with-server.sh):
#   bash scripts/ci-with-server.sh bash scripts/verify-ssr-blocks.sh
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"
node "$DIR/verify-ssr-blocks.mjs"
exit $?
