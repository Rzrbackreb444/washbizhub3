/**
 * probe-middleware.ts
 *
 * Deploy health-probe short-circuit and Redis-safe session-bypass middleware.
 *
 * Background
 * ----------
 * Replit Autoscale probes GET / during promote. The root handler is DB-bound
 * and can stall when Upstash Redis is quota-exhausted, causing the promote to
 * fail with a 500.  These two middleware factories guard against that:
 *
 *   1. probeShortCircuitHandler  — registered as `app.get('/', ...)` BEFORE
 *      session middleware.  Returns 200 "ok" immediately for any request that
 *      looks like a probe (known probe UA, or no text/html in Accept). Real
 *      browsers always send Accept: text/html and are never short-circuited.
 *      Search/social crawlers are explicitly excluded so OG previews work.
 *
 *   2. makeSessionSkipMiddleware — wraps the real session/passport chain and
 *      skips it unconditionally for '/', '/healthz', and '/__health'.  This
 *      is a second line of defence: even if the short-circuit were removed, a
 *      broken Redis cannot 500 the root path.
 *
 * Both pieces are exported so they can be unit-tested against the actual
 * production code without reimplementing them in the test file.
 *
 * History
 * -------
 * 2026-05-22 promote failure: PROBE_UA_RE missed the actual Autoscale UA and
 *   Upstash Redis quota made session middleware hang past the promote timeout.
 * 2026-06 visibility fix: content-bot bypass added so social/search crawlers
 *   with Accept:*\//* still receive the real SSR homepage, not "ok".
 */

import type { Request, Response, NextFunction, RequestHandler } from 'express';

// ── UA classifiers ────────────────────────────────────────────────────────────

/**
 * UAs used by known deploy / k8s health probes.
 * A GET / matching this RE is answered with 200 "ok" before session middleware.
 */
export const PROBE_UA_RE =
  /(GoogleHC|kube-probe|Replit-Healthcheck|Cloud-Run-Healthcheck|Go-http-client|curl)/i;

/**
 * UAs used by search engines and social-media link crawlers.
 * These are explicitly excluded from the probe short-circuit so that OG
 * image / description previews and search-bot crawls always get real SSR HTML.
 */
export const CONTENT_BOT_UA_RE =
  /(googlebot|bingbot|google-inspectiontool|duckduckbot|yandex|baiduspider|applebot|slurp|facebookexternalhit|facebookcatalog|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp|pinterest(?:bot)?|redditbot|embedly|quora link preview|skypeuripreview|vkshare|w3c_validator)/i;

// ── Layer 1 ───────────────────────────────────────────────────────────────────

/**
 * Express route handler for `GET /`.
 * Short-circuits the request with 200 "ok" when the caller looks like a
 * health-probe (recognised probe UA, or Accept header that does not include
 * text/html).  Content bots are always passed through to the real SSR handler
 * regardless of their Accept header.  Mount this BEFORE session middleware.
 *
 * @example
 *   app.get('/', probeShortCircuitHandler);
 */
export const probeShortCircuitHandler: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const ua = String(req.headers['user-agent'] || '');
  const accept = String(req.headers['accept'] || '').toLowerCase();

  if (CONTENT_BOT_UA_RE.test(ua)) {
    next(); // always render the real homepage for search + social crawlers
    return;
  }

  const looksLikeProbe = PROBE_UA_RE.test(ua) || !accept.includes('text/html');
  if (looksLikeProbe) {
    res.status(200).type('text/plain').send('ok');
    return;
  }

  next();
};

// ── Layer 2 ───────────────────────────────────────────────────────────────────

/**
 * Paths that must always skip session middleware, regardless of Redis state.
 * '/' is included so that even if the Layer-1 short-circuit is accidentally
 * removed, a quota-exhausted Redis cannot block the deploy probe.
 */
export const SESSION_SKIP_PATHS = new Set(['/', '/healthz', '/__health']);

/**
 * Wraps the real session middleware with a path-scoped skip for the deploy
 * probe and health-check routes.
 *
 * Passport middleware was removed after the Clerk migration — no strategies
 * are registered and the old passportInit / passportSession params are gone.
 *
 * @param sessionMiddleware  The express-session (or connect-redis) handler.
 *
 * @example
 *   app.use(makeSessionSkipMiddleware(getSession()));
 */
export function makeSessionSkipMiddleware(
  sessionMiddleware: RequestHandler,
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Skip session for health/probe paths — Redis quota exhaustion must not block the deploy probe
    if (SESSION_SKIP_PATHS.has(req.path)) {
      next();
      return;
    }
    sessionMiddleware(req, res, next);
  };
}
