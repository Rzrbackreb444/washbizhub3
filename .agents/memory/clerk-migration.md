---
name: Clerk Auth Migration
description: Patterns and gotchas from the Replit Auth → Clerk migration on this app
---

# Clerk Auth Migration

**Why:** migrated from Replit Auth (OIDC) + Google OAuth + email OTP → Clerk as primary auth

## Bridge column
- `users.id` = legacy Replit Auth subject ID (bridge type: ID bridge)
- Clerk: `sessionClaims.userId` = externalId for migrated users, Clerk native ID for new users
- **Never pass `sessionClaims.userId` to Clerk API calls** — use `auth.userId` for those

## Session/auth fallback chain (server/services/unified-auth.ts)
1. Clerk session (via `getAuth(req)`) — primary
2. Passport/Google OAuth — legacy fallback
3. Session-based (email OTP `session.userId`) — legacy fallback

**Why:** email OTP system in auth-routes.ts was kept intact; sessions still needed

## VALID_FIRST_SEGMENTS
Must include: `sign-in`, `sign-up`, `signed-out` (added to server/vite-wrapper.ts)
Without these, server returns 404 for those SPA routes.

## isFullScreenApp
Sign-in/sign-up routes must be in fullScreenRoutes OR use the startsWith check in AppContent.
Without this, the OnboardingFlow modal overlays the Clerk sign-in widget.
Fix: `location.startsWith('/sign-in') || location.startsWith('/sign-up')`

## Tailwind v3 vs v4
This app uses Tailwind v3/PostCSS. Do NOT set `cssLayerName: "clerk"` in appearance.
That setting is only for Tailwind v4 with @tailwindcss/vite plugin.

## CSP requirements for Clerk
- `script-src`: add `blob: https://*.clerk.accounts.dev https://challenges.cloudflare.com`
- `connect-src`: add `https://*.clerk.accounts.dev https://challenges.cloudflare.com`
- `frame-src`: add `https://challenges.cloudflare.com`
- `worker-src`: add `blob: 'self'` (Clerk uses blob: workers)

## Files deleted
- `server/replit_integrations/auth/` (all 4 files)
- `client/src/hooks/use-auth.ts` (simple fetch hook)
- `client/src/lib/auth-utils.ts` (isUnauthorizedError, redirectToLogin)

## Files kept
- `server/replitAuth.ts` (root level — getSession() still used for session middleware)
- `shared/models/auth.ts` + its re-export in `shared/schema.ts` (users + sessions tables)
