#!/usr/bin/env bash
# Dependency security audit — run before each deploy.
# Exits non-zero if any HIGH or CRITICAL advisories are present.
#
# Usage: ./scripts/security-audit.sh
#
# The audit-level=high threshold matches our risk tolerance:
# - low/moderate: log + warn, do not block
# - high/critical: block deploy
set -euo pipefail

echo "=== npm audit (high+critical only) ==="
# Capture summary; --audit-level high makes npm exit non-zero only if a finding
# meets or exceeds 'high'. Production-only narrows blast radius.
npm audit --audit-level=high --omit=dev || EXIT_CODE=$?

EXIT_CODE=${EXIT_CODE:-0}

echo ""
echo "=== Outdated packages (informational) ==="
npm outdated || true

echo ""
if [ "$EXIT_CODE" -ne 0 ]; then
  echo "❌ HIGH/CRITICAL vulnerabilities present — block deploy until resolved."
  exit "$EXIT_CODE"
else
  echo "✅ No HIGH/CRITICAL vulnerabilities."
fi
