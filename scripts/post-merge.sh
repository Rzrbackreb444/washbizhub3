#!/bin/bash
# Post-merge setup: runs automatically after a task merge.
# Idempotent, non-interactive, fail-fast.
set -e

# Install any new dependencies from the merged branch (no-op when lockfile unchanged).
npm install --no-audit --no-fund

echo "Post-merge setup complete."
