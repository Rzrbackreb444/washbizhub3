#!/usr/bin/env bash
# CI guard: catch banned "free" promises and "free grade" copy in email templates,
# server route handlers, admin notification messages, and client-side React
# components / toast calls.
#
# These patterns contradict the paid-gate policy:
#   • No free CLEANBI grades are given (analysis costs $39–$79).
#   • Equipment Vault appraisals are a paid feature.
#   • Service Guy AI diagnoses beyond the free-tier cap must not be
#     advertised as free in outbound email.
#   • Valuations (OPL, EBITDA) are always paid services.
#
# Exclusions applied:
#   1. Lines that are pure // comments are stripped (policy notes inside
#      source files, not template copy). e.g. cleanbi-score-copy.ts says
#      "no free grade is shown" in a code comment — documenting the rule.
#   2. JSX block comments ({/* ... */}), including multi-line ones, are
#      stripped in their entirety before grepping both client/src/ files and
#      email template files.  The pre-strip is done with a perl -0777 pass
#      so that continuation lines of a multi-line comment (lines 2+ of
#      {/* ... */}) are never scanned — they do NOT need a copy-guard-ok
#      marker because the whole block is removed before any pattern match
#      runs.  Single-line openers ({/* on a line that never closes in that
#      file) are filtered by the residual :\s*\{/\* grep -v as a safety net.
#   3. Lines containing "copy-guard-ok" are stripped — explicit per-line
#      suppression for intentional product copy (demo labels, admin metrics,
#      SEO marketing descriptions) that is reviewed and approved.
#   4. In client/src/ the "3/mo" pattern uses a word boundary (\b3/mo\b)
#      so dollar amounts like "$123/mo" and "$423/mo" are not flagged.
#   5. client/src/lib/seo-config.ts and client/src/lib/aeo-schemas.ts are
#      excluded from client scanning — they hold deliberate SEO/schema copy
#      that is maintained separately.
#
# Exit 0 = clean. Exit 1 = banned copy found; output shows the matches.

set -euo pipefail

EMAIL_DIR="server/email"

# The entire server/ tree is scanned for banned copy, excluding the email/
# subdirectory (already covered by Scan 1) and seed-*.ts files (they seed
# website/blog content, not route/notification messages). No manual file
# list is needed — any new *-routes.ts, *-notifications.ts, or other server
# file is picked up automatically.
SERVER_DIR="server"
SERVER_EXCLUDE_DIR="email"

# Client-side directory (React components, hooks, pages, toast calls).
CLIENT_DIR="client/src"

# SEO/schema config files within client/src that hold deliberate marketing
# copy — excluded from the client scan to avoid false positives.
CLIENT_EXCLUDE_PATHS=(
  "client/src/lib/seo-config.ts"
  "client/src/lib/aeo-schemas.ts"
)

FAIL=0

echo "=== Email copy guard: scanning for banned free-promise / free-grade patterns ==="
echo "    Targets: ${EMAIL_DIR}/ + all server/*.ts (excl. email/ and seed-*.ts) + ${CLIENT_DIR}/"
echo ""

# Helper: grep for a pattern in a single target (file or directory),
# strip pure-comment lines and multi-line JSX block comments, and return
# matches.
# Usage: grep_non_comment <pattern> <target>
# Comment lines in grep output look like:  path/file.ts:42:  // some comment
# The regex :[0-9]+:\s*// identifies them reliably.
# Multi-line JSX block comments ({/* ... */} spanning more than one line) are
# pre-stripped via a perl -0777 pass before any pattern match runs, matching
# the same treatment applied to client/src/ files by grep_client.
grep_non_comment() {
  local pattern="$1"
  local target="$2"

  if [[ -d "$target" ]]; then
    # Pre-strip multi-line JSX block comments from each file, then grep.
    # Output format mirrors recursive grep: "file.ts:42:  matched line"
    find "$target" -name "*.ts" -print0 \
      | while IFS= read -r -d '' f; do
          perl -0777 -pe 's/\{\/\*(?:[^*]|\*(?!\/))*\n(?:[^*]|\*(?!\/))*\*\/\}//g' "$f" \
            | grep -niE "$pattern" \
            | sed "s|^|${f}:|"
        done \
      | grep -vE ':[0-9]+:\s*//' \
      | grep -v 'copy-guard-ok' \
      || true
  elif [[ -f "$target" ]]; then
    # Single-file output: "42:  // comment" — one colon before the code.
    perl -0777 -pe 's/\{\/\*(?:[^*]|\*(?!\/))*\n(?:[^*]|\*(?!\/))*\*\/\}//g' "$target" \
      | grep -niE "$pattern" \
      | grep -vE '^[0-9]+:\s*//' \
      | grep -v 'copy-guard-ok' \
      || true
  fi
}

# Run the core banned-pattern checks that apply to ALL targets
# (email templates and server route/notification files alike).
check_core_patterns() {
  local target="$1"
  local local_fail=0
  local m

  # ── Pattern 1: "free grade" or "grade free" ────────────────────────────────
  # Catches copy that promises a free CLEANBI grade to the reader.
  m=$(grep_non_comment 'free\s+grade|grade\s+free' "$target")
  if [[ -n "$m" ]]; then
    echo "FAIL — 'free grade' / 'grade free' copy found in ${target}:"
    echo "$m"
    echo ""
    FAIL=1; local_fail=1
  fi

  # ── Pattern 2: "3/mo" paired with "free" ──────────────────────────────────
  # The original offending copy said "3/mo free for any address" for CLEANBI.
  # Scoped to lines that pair "3/mo" with "free" so that accurate tier-limit
  # disclosures (e.g. "3/mo on the free account") don't false-positive — only
  # the CLEANBI-style implicit free-offer framing is blocked.
  m=$(grep_non_comment '3/mo.*free|free.*3/mo' "$target")
  if [[ -n "$m" ]]; then
    echo "FAIL — '3/mo' + 'free' copy found in ${target} (verify it doesn't imply free CLEANBI):"
    echo "$m"
    echo ""
    FAIL=1; local_fail=1
  fi

  return $local_fail
}

# Run the email-specific banned-pattern checks (tool-level "free" promises
# that are too broad to apply to URL slugs and page-title strings in routes).
check_email_patterns() {
  local target="$1"
  local m

  # ── Pattern 3: free appraisal promise (Equipment Vault) ────────────────────
  # Catches copy like "appraise any washer/dryer free" or "free appraisal".
  # Uses .* so words between "apprais…" and "free" are allowed on the same line.
  m=$(grep_non_comment 'apprais.*free|free.*apprais' "$target")
  if [[ -n "$m" ]]; then
    echo "FAIL — free appraisal promise found in ${target} (Equipment Vault is a paid feature):"
    echo "$m"
    echo ""
    FAIL=1
  fi

  # ── Pattern 4: free diagnosis promise (Service Guy AI) ─────────────────────
  # Catches copy like "diagnose machine errors free" or "free diagnosis".
  # Uses .* so words between "diagnos…" and "free" are allowed on the same line.
  m=$(grep_non_comment 'diagnos.*free|free.*diagnos' "$target")
  if [[ -n "$m" ]]; then
    echo "FAIL — free diagnosis promise found in ${target} (Service Guy AI is a paid-gate tool):"
    echo "$m"
    echo ""
    FAIL=1
  fi

  # ── Pattern 5: free valuation promise ──────────────────────────────────────
  # Catches copy like "valuation free" or "free valuation" in email body copy.
  # OPL and EBITDA valuations are always paid. Scoped to email only because
  # server/routes.ts legitimately contains a /free-laundromat-valuation-calculator
  # redirect slug and SEO title that would otherwise false-positive here.
  m=$(grep_non_comment 'valuat.*free|free.*valuat' "$target")
  if [[ -n "$m" ]]; then
    echo "FAIL — free valuation promise found in ${target} (valuations are always paid):"
    echo "$m"
    echo ""
    FAIL=1
  fi

  # ── Pattern 6: numeric usage cap paired with "free" ────────────────────────
  # Catches copy like "free, 2/mo" or "2/mo free" — a per-month limit framed
  # as a free offer. Also catches the equivalent per-week form: "free, 3/week"
  # or "3/week free". Uses loose middle (,?\s*) to handle both forms.
  m=$(grep_non_comment 'free,?\s*[0-9]+/mo|[0-9]+/mo,?\s*free|free,?\s*[0-9]+/week|[0-9]+/week,?\s*free' "$target")
  if [[ -n "$m" ]]; then
    echo "FAIL — numeric per-month/per-week cap paired with 'free' found in ${target}:"
    echo "$m"
    echo ""
    FAIL=1
  fi

  # ── Pattern 7: aggregate "N free tools" framing ─────────────────────────────
  # Catches subject/preheader/intro copy like "4 free tools waiting" or
  # "free tools unlock" that bundles paid-gate features under a "free" umbrella.
  # Even when individual bullets are accurate, this aggregate framing misleads
  # buyers about what requires a paid plan.
  m=$(grep_non_comment '[0-9]+\s+free\s+tools|free\s+tools\s+(waiting|unlock|inside)' "$target")
  if [[ -n "$m" ]]; then
    echo "FAIL — aggregate 'N free tools' framing found in ${target} (paid-gate tools must not be bundled as free):"
    echo "$m"
    echo ""
    FAIL=1
  fi

  # ── Pattern 8: Hood Reports "free" promise without a weekly cap ────────────
  # Hood Reports free tier = 3 ZIPs/week for authenticated users.  Copy that
  # pairs "hood report" with "free" but omits a "/week" qualifier is either
  # overclaiming (implying unlimited access) or has drifted from the gate.
  # Lines that also contain "/week" are allowed — they carry an accurate limit.
  m=$(grep_non_comment 'hood.?reports?\b.*free|free.*\bhood.?reports?' "$target" \
      | grep -iv '/week' || true)
  if [[ -n "$m" ]]; then
    echo "FAIL — Hood Reports advertised as 'free' without a '/week' limit qualifier in ${target}:"
    echo "       (free tier = 3 ZIPs/week for authed users; paid plans are unlimited)"
    echo "$m"
    echo ""
    FAIL=1
  fi
}

# Helper: grep for a pattern in client/src/ (*.ts and *.tsx), applying all
# client-side exclusions:
#   • // comment lines
#   • JSX block comments ({/* ... */}), including multi-line ones — the entire
#     block is pre-stripped via a perl -0777 pass before any grep runs, so
#     continuation lines of a multi-line comment are never scanned.
#   • Lines containing the "copy-guard-ok" suppression marker
# Usage: grep_client <pattern>
grep_client() {
  local pattern="$1"

  # Build a regex that matches any of the excluded file paths.
  local excl_regex
  excl_regex=$(printf '%s\n' "${CLIENT_EXCLUDE_PATHS[@]}" | sed 's|.*/||' | paste -sd'|')

  # Pre-strip multi-line JSX block comments from each file before grepping.
  # perl -0777 slurps the whole file so the regex can match across line
  # boundaries.  Only comments that genuinely span more than one line are
  # removed; single-line {/* copy-guard-ok: ... */} markers are preserved so
  # the downstream "grep -v copy-guard-ok" filter still suppresses approved
  # lines whose marker lives in a trailing same-line JSX comment.
  #
  # Regex:  \{\/\*(?:[^*]|\*(?!\/))*\n(?:[^*]|\*(?!\/))*\*\/\}
  #
  #   {/*                    — opening delimiter
  #   (?:[^*]|\*(?!\/))*    — content chars before the first newline; allows
  #                            any char that is NOT `*`, or a `*` not followed
  #                            by `/`, so `*/` can never appear mid-content
  #                            and the match cannot "escape" past a real `*/}`
  #   \n                     — at least one newline (makes the comment multi-line)
  #   (?:[^*]|\*(?!\/))*    — remaining comment body (same safe char class,
  #                            can span many more lines)
  #   *\/\}                  — closing delimiter
  #
  # Because the content class cannot consume `*/`, a single-line comment such
  # as `{/* Hero — public, share-friendly */}` stops at the first `*` that
  # precedes `/`, so `\n` never matches and the pattern does not fire.  This
  # prevents the greedy `[^\n]*` overshoot that would otherwise swallow the
  # `*/}` on the same line and then mis-pair with a remote closing delimiter.
  find "$CLIENT_DIR" \( -name "*.ts" -o -name "*.tsx" \) -print0 \
    | while IFS= read -r -d '' f; do
        perl -0777 -pe 's/\{\/\*(?:[^*]|\*(?!\/))*\n(?:[^*]|\*(?!\/))*\*\/\}//g' "$f" \
          | grep -niE "$pattern" \
          | sed "s|^|${f}:|"
      done \
    | grep -vE ':[0-9]+:\s*//'       \
    | grep -vE ':[0-9]+:\s*\{/\*'   \
    | grep -v 'copy-guard-ok'        \
    | grep -vE "(${excl_regex})"     \
    || true
}

# ── Scan 1: email templates (core + email-specific patterns) ─────────────────
echo "--- Scanning ${EMAIL_DIR}/ ---"
EMAIL_FAIL_BEFORE=$FAIL
check_core_patterns "$EMAIL_DIR" || true
check_email_patterns "$EMAIL_DIR"
if [[ $FAIL -eq $EMAIL_FAIL_BEFORE ]]; then
  echo "OK — no banned free-promise copy found in ${EMAIL_DIR}/."
fi
echo ""

# ── Scan 2: all server TypeScript files (core patterns, excl. email/ and seed content) ──
# seed-*.ts files seed website/blog content — not route/notification messages —
# so they are excluded here and tracked by content-review processes instead.
echo "--- Scanning ${SERVER_DIR}/ (excl. ${SERVER_EXCLUDE_DIR}/ and seed-*.ts) ---"
SERVER_FAIL_BEFORE=$FAIL

m=$(grep -rniE 'free\s+grade|grade\s+free' "$SERVER_DIR" \
      --include="*.ts" --exclude-dir="$SERVER_EXCLUDE_DIR" \
      --exclude="seed-*.ts" \
    | grep -vE ':[0-9]+:\s*//' \
    | grep -v 'copy-guard-ok' \
    || true)
if [[ -n "$m" ]]; then
  echo "FAIL — 'free grade' / 'grade free' copy found in ${SERVER_DIR}/:"
  echo "$m"
  echo ""
  FAIL=1
fi

m=$(grep -rniE '3/mo.*free|free.*3/mo' "$SERVER_DIR" \
      --include="*.ts" --exclude-dir="$SERVER_EXCLUDE_DIR" \
      --exclude="seed-*.ts" \
    | grep -vE ':[0-9]+:\s*//' \
    | grep -v 'copy-guard-ok' \
    || true)
if [[ -n "$m" ]]; then
  echo "FAIL — '3/mo' + 'free' copy found in ${SERVER_DIR}/ (verify it doesn't imply free CLEANBI):"
  echo "$m"
  echo ""
  FAIL=1
fi

if [[ $FAIL -eq $SERVER_FAIL_BEFORE ]]; then
  echo "OK — no banned free-promise copy found in ${SERVER_DIR}/ (excl. ${SERVER_EXCLUDE_DIR}/ and seed-*.ts)."
fi
echo ""

# ── Scan 3: client/src/ (React components, hooks, pages, toast calls) ────────
echo "--- Scanning ${CLIENT_DIR}/ ---"
CLIENT_FAIL=0

# Pattern 1: "free grade" / "grade free"
cm1=$(grep_client 'free\s+grade|grade\s+free')
if [[ -n "$cm1" ]]; then
  echo "FAIL — 'free grade' / 'grade free' copy found in client/src/:"
  echo "$cm1"
  echo ""
  CLIENT_FAIL=1
  FAIL=1
fi

# Pattern 2: "3/mo" — uses word boundaries (\b) so dollar amounts like
# "$123/mo" are not matched (the digit before 3 kills the left boundary).
cm2=$(grep_client '\b3/mo\b')
if [[ -n "$cm2" ]]; then
  echo "FAIL — '3/mo' copy found in client/src/ (verify it doesn't imply free CLEANBI):"
  echo "$cm2"
  echo ""
  CLIENT_FAIL=1
  FAIL=1
fi

# Pattern 6 (client mirror): numeric per-week cap paired with "free"
# Catches copy like "free, 3/week" or "3/week free" in React components,
# toasts, modals, and marketing cards — mirroring the email Pattern 6 check.
cm6=$(grep_client 'free,?\s*[0-9]+/week|[0-9]+/week,?\s*free')
if [[ -n "$cm6" ]]; then
  echo "FAIL — numeric per-week cap paired with 'free' found in client/src/:"
  echo "$cm6"
  echo ""
  CLIENT_FAIL=1
  FAIL=1
fi

# Pattern 6b (client mirror): numeric per-month cap paired with "free"
# Catches copy like "free, 5/mo" or "5/mo free" in React components,
# toasts, modals, and marketing cards — mirroring the /mo branch of the
# email Pattern 6 check.  Pattern 2 above only catches the bare \b3/mo\b
# token; this check covers any digit + /mo when paired with "free".
cm6b=$(grep_client 'free,?\s*[0-9]+/mo|[0-9]+/mo,?\s*free')
if [[ -n "$cm6b" ]]; then
  echo "FAIL — numeric per-month cap paired with 'free' found in client/src/:"
  echo "$cm6b"
  echo ""
  CLIENT_FAIL=1
  FAIL=1
fi

if [[ $CLIENT_FAIL -eq 0 ]]; then
  echo "OK — no banned copy found in ${CLIENT_DIR}/."
fi
echo ""

# ── Fixture self-test: verify grep_client strips multi-line JSX comments ──────
# This step runs a committed fixture file through the same perl pre-strip and
# filter pipeline that grep_client uses for client/src/ files.  It asserts:
#   (a) A multi-line {/* … */} JSX block comment containing "free grade" is
#       fully removed by the perl pass — the banned text never reaches grep.
#   (b) A single-line comment carrying "copy-guard-ok" alongside "free grade"
#       is suppressed by the "grep -v copy-guard-ok" filter.
# Both paths must suppress cleanly (no output) for the step to pass.
echo "--- Fixture self-test: multi-line JSX comment stripping ---"
FIXTURE="scripts/__fixtures__/copy-guard-multiline.tsx.fixture"
if [[ ! -f "$FIXTURE" ]]; then
  echo "FAIL — fixture file not found: ${FIXTURE}"
  FAIL=1
else
  # Mimic the grep_client pipeline exactly:
  #   1. perl -0777 pre-strips multi-line {/* … */} JSX block comments.
  #   2. grep -niE matches the banned pattern (case-insensitive, numbered lines).
  #   3. grep -vE drops pure // comment lines (single-file format: "N: //…").
  #   4. grep -vE drops residual single-line {/* openers left by the perl pass.
  #   5. grep -v drops copy-guard-ok suppressed lines.
  fixture_hits=$(
    perl -0777 -pe 's/\{\/\*(?:[^*]|\*(?!\/))*\n(?:[^*]|\*(?!\/))*\*\/\}//g' "$FIXTURE" \
      | grep -niE 'free\s+grade|grade\s+free' \
      | grep -vE '^[0-9]+:\s*//' \
      | grep -vE '^[0-9]+:\s*\{/\*' \
      | grep -v 'copy-guard-ok' \
      || true
  )
  if [[ -n "$fixture_hits" ]]; then
    echo "FAIL — grep_client pre-strip did NOT suppress the multi-line JSX comment in the fixture:"
    echo "$fixture_hits"
    echo ""
    FAIL=1
  else
    echo "OK — multi-line JSX comment and copy-guard-ok line both suppressed correctly."
  fi
fi
echo ""

# ── Summary ──────────────────────────────────────────────────────────────────
if [[ $FAIL -eq 0 ]]; then
  echo "=== All checks passed — no banned free-promise copy found. ==="
else
  echo "=== FAILED — banned free-promise copy detected. See above. ==="
fi

exit $FAIL
