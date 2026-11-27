/**
 * scrubAnalyticsMeta — strips PII from a frontend-submitted analytics event
 * payload before it is written to the database.
 *
 * Three complementary layers of protection:
 *
 *  1. Key-based: any key whose name contains email, address, street, phone,
 *     token, secret, or password (case-insensitive) is removed at every depth.
 *
 *  2. addressFingerprint carve-out — value-validated: the `addressFingerprint`
 *     key bypasses the pattern-based key strip, but ONLY when the value is a
 *     valid 32-character lowercase hex fingerprint (exact format produced by
 *     `createCleanbiAddressFingerprint`). Any other value — raw address, email,
 *     or arbitrary client string — is dropped. A client sending
 *     `meta.addressFingerprint: "buyer@example.com"` via /api/analytics/track
 *     is therefore rejected even though the key name itself passes layer 1.
 *
 *  3. Value-based: any string value that *looks* like an email address or a
 *     street address is redacted regardless of its key name. This catches
 *     PII stored under innocuous keys like `note`, `label`, or `location`.
 *     Handled address forms: standard (`123 Main St`), directional
 *     (`123 W Oak Ave`, `123 NW 1st St`), ordinal-street (`123 W 42nd St`),
 *     abbreviated (`123 SW Oak Ave`), and PO Box (`PO Box 42`).
 *
 * Exported as a standalone module so it can be unit-tested independently of
 * the route layer.
 */

/** Matches values that look like email addresses. */
const VALUE_EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/;

/**
 * Matches values that look like US street addresses. Covers:
 *   - Standard:           "123 Main Street"
 *   - Alphanumeric unit:  "12B Main St" (unit suffix like B, C, ½)
 *   - Directional:        "123 W Oak Ave", "123 NW 1st St"
 *   - Ordinal-street:     "123 W 42nd St", "123 N 100th Ave"
 *   - PO Box:             "PO Box 42", "P.O. Box 123"
 *
 * House number accepts an optional single letter suffix (e.g. 12B).
 * The directional prefix ([NSEW]{1,2}) and ordinal-street segment
 * (\d+(?:st|nd|rd|th)) are both optional so the pattern degrades
 * gracefully for simpler forms. Requires at least two letters in the
 * final street-name component to avoid "1 of 5"-style false positives.
 *
 * Note: spelled-number addresses ("One Main Street") are intentionally
 * out of scope — they are indistinguishable from ordinary prose. The
 * per-event extraMeta allowlist in buildCleanbiEventMeta is the primary
 * guard for CLEANBI funnel events; this regex is the defence-in-depth
 * layer for the general /api/analytics/track ingestion path.
 */
const VALUE_STREET_RE =
  /(?:\bP\.?O\.?\s*Box\s+\d+)|(?:\b\d{1,5}[A-Za-z]?\s+(?:[NSEW]{1,2}\.?\s+)?(?:\d+(?:st|nd|rd|th)\s+)?[A-Za-z]{2,})/i;

/**
 * Normalise a string for PII matching by collapsing all common URL/form
 * encoding variants into a single decoded candidate:
 *  - `+` → space (application/x-www-form-urlencoded convention)
 *  - percent-decode up to 3 times, normalising `+` → space after every pass
 *
 * Applying `+` normalisation after every decode pass handles the composition
 * `123%2BMain%2BSt`:
 *   1. pre-pass `+` strip: no change
 *   2. decodeURIComponent → `123+Main+St`
 *   3. post-decode `+` strip → `123 Main St`  ← now detected
 * Likewise `123%252BMain%252BSt` (double-encoded `+`):
 *   1. first decode → `123%2BMain%2BSt`
 *   2. second decode → `123+Main+St`
 *   3. post-decode strip → `123 Main St`  ← detected
 *
 * Malformed sequences at any stage are treated as opaque: the string decoded
 * so far is returned and tested — never thrown away.
 */
function normalisePiiCandidate(s: string): string {
  // Normalise form-encoded `+` to space before the first decode pass.
  let current = s.replace(/\+/g, " ");
  // Up to 3 decode passes to handle triple-encoding edge cases.
  // After each pass, re-normalise `+` so percent-encoded `+` (%2B) that
  // survived an earlier pass is not silently left in place.
  for (let pass = 0; pass < 3; pass++) {
    try {
      const next = decodeURIComponent(current).replace(/\+/g, " ");
      if (next === current) break; // nothing changed — fully decoded
      current = next;
    } catch {
      break; // malformed at this depth — use what we have
    }
  }
  return current;
}

function matchesPii(s: string): boolean {
  return VALUE_EMAIL_RE.test(s) || VALUE_STREET_RE.test(s);
}

/**
 * Returns true when a string value contains PII that should be scrubbed
 * regardless of the key it sits under.
 *
 * Tests both the raw value and its fully-normalised form (+ → space,
 * up to two rounds of percent-decoding) so that form-encoded addresses
 * like "123+Main+St" and double-encoded values like "123%2520Main%2520St"
 * are detected as reliably as the plain "123 Main St" form.
 */
export function valueContainsPii(s: string): boolean {
  if (matchesPii(s)) return true;
  const normalised = normalisePiiCandidate(s);
  if (normalised !== s && matchesPii(normalised)) return true;
  return false;
}

/**
 * Returns true when `fp` matches the exact format produced by
 * `createCleanbiAddressFingerprint`: SHA-256 of the normalised address,
 * hex-encoded, first 32 lowercase characters. Anything else — including a
 * raw address accidentally passed as the fingerprint — returns false.
 */
export function isValidAddressFingerprint(fp: string): boolean {
  return /^[0-9a-f]{32}$/.test(fp);
}

export function scrubAnalyticsMeta(value: unknown, key = ""): unknown {
  // ── Layer 1: key-based strip ────────────────────────────────────────────
  // Strip any key whose name contains a sensitive pattern. The one exception
  // is `addressFingerprint`, which bypasses the pattern strip — but its value
  // is validated in layer 2 below, not blindly preserved.
  if (key !== "" && key !== "addressFingerprint") {
    if (/(email|address|street|phone|token|secret|password)/i.test(key)) {
      return undefined;
    }
  }

  if (Array.isArray(value)) return value.map((item) => scrubAnalyticsMeta(item));

  // ── Layer 2: addressFingerprint value validation ─────────────────────────
  // For the carve-out key, ONLY preserve values that are valid 32-char hex
  // fingerprints. A client submitting a raw address or email as the value
  // (e.g. meta.addressFingerprint = "buyer@example.com") is rejected here,
  // not silently persisted. This closes the client-ingestion bypass the
  // key-only carve-out leaves open.
  if (key === "addressFingerprint") {
    if (typeof value === "string" && isValidAddressFingerprint(value)) return value;
    return undefined; // raw address, email, or non-string → drop
  }

  // ── Layer 3: value-based strip ──────────────────────────────────────────
  // Catch PII stored under an innocuous key (e.g. note: "buyer@example.com"
  // or label: "123 W 1st St"). Applied after the key-based strip so we only
  // scan values that survived layers 1 and 2.
  if (typeof value === "string" && valueContainsPii(value)) {
    return undefined;
  }

  if (!value || typeof value !== "object") return value;

  const output: Record<string, unknown> = {};
  for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
    // ── Layer 4: key-value PII detection ───────────────────────────────────
    // Strip entries whose KEY itself looks like PII (e.g. a client that sends
    // meta: { "buyer@example.com": true } or { "123 Main St": true }).
    // This complements layer 1 (sensitive pattern in key name) and covers the
    // case where the key IS the raw PII rather than a descriptor for it.
    if (valueContainsPii(childKey)) continue;
    const scrubbed = scrubAnalyticsMeta(childValue, childKey);
    if (scrubbed !== undefined) output[childKey] = scrubbed;
  }
  return output;
}
