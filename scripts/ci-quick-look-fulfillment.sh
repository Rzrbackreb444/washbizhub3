#!/usr/bin/env bash
# CI wrapper for the Quick Look fulfillment regression test.
# The test needs the app serving on :5000 (it hits /api/cleanbi/report-pdf-status).
# Server lifecycle is handled by the shared harness (scripts/ci-server-harness.sh).
set -u

HARNESS_TAG="${HARNESS_TAG:-ci-quick-look}"
export HARNESS_TAG
. "$(dirname "$0")/ci-server-harness.sh"

ensure_server_ready

# Run the server-side fulfillment tests (payload / PDF-status contract).
npx tsx scripts/test-quick-look-fulfillment.ts || exit $?

# Run the client-rendering regression tests (access-level logic + source-
# structure guards that prevent re-locking the metrics Quick Look buyers paid for).
npx tsx scripts/test-quick-look-client-rendering.ts
exit $?
