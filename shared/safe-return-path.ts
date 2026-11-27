/**
 * Shared validation for post-authentication return destinations.
 *
 * Legacy auth aliases (/login, /auth, /signin, /signup) can carry a return
 * destination that is eventually handed to Clerk as `redirect_url`. That value
 * comes from the URL, so it is attacker-controlled.
 *
 * This lives in `shared/` on purpose: the same request can be handled by the
 * server's canonical redirect middleware OR by the SPA router, depending on how
 * the shell is delivered. Two separate implementations would drift, and the
 * weaker one becomes the bypass. One definition, both consumers.
 */

/**
 * Query params that must never be copied into an auth `redirect_url`.
 *
 * A CLEANBI address is frequently a home or a private acquisition target.
 * Embedding it in the auth URL pushes it into browser history, referrer
 * headers, and the identity provider's logs. The pending-intent in
 * localStorage already restores the analysis after sign-in, so the address does
 * not need to make the round trip.
 */
export const SENSITIVE_RETURN_PARAMS = ["address", "businessName"] as const;

/**
 * Accept only same-origin, path-relative return destinations.
 *
 * Reflecting an unvalidated value turns a trusted redirect into an **open
 * redirect** — an attacker bounces victims off this domain, borrowing its
 * credibility for a phishing page.
 *
 * Validation runs against the fully decoded value as well as the raw one:
 * `/%2fevil.example` and `/%252fevil.example` look like rooted internal paths
 * to a naive check but decode into a protocol-relative `//host`.
 *
 * Returns the original (still-encoded) string when safe, otherwise null.
 */
export function sanitizeInternalReturnPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  // Bounded decode loop: stop as soon as decoding is a no-op; if the value is
  // STILL changing after several passes it is a decode bomb, so refuse it
  // rather than trusting a partially decoded result.
  let decoded = trimmed;
  for (let pass = 0; ; pass++) {
    let next: string;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      return null; // malformed percent-encoding
    }
    if (next === decoded) break;
    if (pass >= 4) return null; // still mutating after 5 passes
    decoded = next;
  }

  for (const candidate of [trimmed, decoded]) {
    if (!candidate.startsWith("/")) return null;             // must be rooted
    if (/^\/[/\\]/.test(candidate)) return null;             // "//host", "/\host"
    if (/[\\]/.test(candidate)) return null;                 // no backslashes at all
    if (/^[a-z][a-z0-9+.-]*:/i.test(candidate)) return null; // any scheme
    if (/[\u0000-\u001f\u007f]/.test(candidate)) return null; // controls, incl. CR/LF
  }

  // Belt and braces: an internal return path has no legitimate need for an
  // encoded path delimiter, and it is the main way one gets smuggled past a
  // validator that inspects only the raw string.
  if (/%(?:2f|5c)/i.test(trimmed)) return null;

  return trimmed;
}

/**
 * Strip sensitive params from a `path?query` return destination.
 * Input and output are both path-relative.
 */
export function stripSensitiveParams(returnPath: string): string {
  const queryStart = returnPath.indexOf("?");
  if (queryStart === -1) return returnPath;

  const pathname = returnPath.slice(0, queryStart);
  const params = new URLSearchParams(returnPath.slice(queryStart + 1));
  for (const key of SENSITIVE_RETURN_PARAMS) params.delete(key);

  const rest = params.toString();
  return rest ? `${pathname}?${rest}` : pathname;
}

/**
 * Build the canonical auth query string from an untrusted `window.location.search`.
 *
 * Reads only the return-destination params (`redirect_url`, legacy `redirect`),
 * validates them, strips sensitive values, and re-emits an explicit query.
 * Everything else in the incoming search is intentionally dropped — copying the
 * full string forward is what let a hostile `redirect_url` through.
 *
 * Returns "" when there is no usable return destination.
 */
export function buildAuthRedirectQuery(search: string): string {
  if (!search) return "";
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );

  // URLSearchParams.get() returns the first value, so a duplicated param
  // cannot be used to smuggle a second, hostile value past validation.
  const raw = params.get("redirect_url") ?? params.get("redirect");
  const safe = sanitizeInternalReturnPath(raw);
  if (!safe) return "";

  const cleaned = stripSensitiveParams(safe);
  return `?redirect_url=${encodeURIComponent(cleaned)}`;
}

/**
 * Build a `/sign-in?redirect_url=...` URL that returns the user to where they
 * are now, with sensitive params removed.
 */
export function buildSignInUrl(
  pathname: string,
  search: string,
  signInPath = "/sign-in",
): string {
  const here = sanitizeInternalReturnPath(`${pathname}${search || ""}`);
  if (!here) return signInPath;
  const cleaned = stripSensitiveParams(here);
  return `${signInPath}?redirect_url=${encodeURIComponent(cleaned)}`;
}
