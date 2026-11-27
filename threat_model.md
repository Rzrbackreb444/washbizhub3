# Threat Model

## Project Overview

WashBizHub is a production SaaS platform for laundromat operators, buyers, brokers, and vendors. It serves a React/Vite frontend from a Node/Express TypeScript backend and stores application data in PostgreSQL via Drizzle ORM, with Redis used for some rate limiting and caching. The application exposes many JSON APIs for account management, admin operations, AI-assisted analysis, payments, uploads, marketplace/community features, and share/export flows. Authentication is handled through server-side sessions with multiple login methods (Google OAuth, Replit/session-backed flows, email OTP, and password reset/magic-link style flows).

## Assets

- **User accounts and sessions** -- session cookies, admin cookies, password reset tokens, email verification tokens, OAuth-linked accounts, and account role flags. Compromise permits impersonation and access to paid reports, dashboards, and private business data.
- **Admin capabilities** -- admin dashboards, promotional controls, SEO controls, catalog sync, indexing actions, analytics, outreach tooling, enterprise distributor management, and any route that changes site-wide content or pricing. Compromise would enable full platform takeover.
- **Payment and fulfillment state** -- Stripe customer IDs, subscriptions, report purchases, credit balances, checkout sessions, webhook events, and fulfillment metadata. Tampering could grant paid features without payment or corrupt entitlements.
- **Private business data** -- saved analyses, reports, marketplace content, messages, book/content studio data, uploaded files, calendar bookings, distributor/contact information, and customer email addresses. Exposure could leak proprietary business intelligence and PII.
- **Application secrets and privileged integrations** -- session secrets, Stripe secrets, Google OAuth credentials, Google Calendar/Drive access, object storage access, email provider keys, and external AI/API credentials. Exposure or misuse can lead to account compromise or large downstream cost.
- **Public content with privileged generation paths** -- SEO pages, AI-generated content, public share links, newsletters, and uploaded assets. These can become attack vectors when privileged generation or publishing routes are reachable by untrusted users.

## Trust Boundaries

- **Browser to backend API** -- all client input is untrusted. Every API endpoint must authenticate, authorize, validate input, and avoid trusting client-supplied role, price, ownership, calendar, or object metadata.
- **Authenticated user to admin boundary** -- many routes are mounted under `/api/admin*` or perform content, billing, enterprise, or publishing actions. Admin privilege must be enforced server-side on every path.
- **Backend to PostgreSQL** -- the server can read and modify sensitive user, payment, and content records. Query construction and per-user scoping must prevent injection and unauthorized cross-tenant or cross-user access.
- **Backend to Stripe and other third parties** -- webhook payloads and checkout verification must be bound to signed provider data. Outbound calls to Google, AI providers, object storage, and other APIs must not accept attacker-controlled destinations without validation.
- **Backend to object storage** -- uploads and object reads cross a boundary into persistent file storage. ACLs and path normalization must prevent unauthorized publication or retrieval.
- **Backend to privileged integrations** -- Google Calendar, Google Drive, AI providers, and enterprise email/security helpers act with application-owned credentials. Public callers must never inherit those privileges just because they can reach an HTTP route.
- **Public share/public asset boundary** -- report shares, public objects, SEO pages, and exported artifacts deliberately cross from private data to public delivery. Only explicitly intended content should cross this boundary.
- **Development-only vs production boundary** -- `artifacts/mockup-sandbox/**` is assumed dev-only and should be ignored unless production reachability is demonstrated. Production assumptions: `NODE_ENV=production`, traffic is TLS-terminated by the platform.

## Scan Anchors

- **Production entry points**: `server/index.ts`, `server/routes.ts`, `server/routes/**`, plus route files registered directly from `server/index.ts`.
- **Highest-risk code areas**: auth (`server/auth-routes.ts`, `server/replitAuth.ts`, `server/services/unified-auth.ts`, `server/googleAuth.ts`), admin (`server/admin-routes.ts`, `server/routes/admin-control.ts`, `server/promo-code-routes.ts`, `server/routes/service-guy-admin.ts`), payments (`server/index.ts`, `server/report-purchase-routes.ts`, `server/*checkout*`, auxiliary webhook handlers, `server/sitescore-checkout.ts`), object storage/uploads (`server/objectStorage.ts`, `server/uploadTokenStore.ts`, `server/routes/community-social.ts`, upload routes), booking/scheduling (`server/booking-routes.ts`, `server/routes/google-calendar.ts`), legacy identifier-driven marketing/profile routes (`server/marketing-loyalty-routes.ts`, `server/profile-routes.ts`), and privileged integration routes (`server/routes/google-calendar.ts`, `server/routes/google-drive.ts`, `server/routes/ai-orchestration.ts`, `server/cleanbi-explorer-routes.ts`).
- **Public surfaces**: SEO/blog/listings/public share links/public objects, anonymous lead-generation endpoints, unauthenticated booking or AI routes, unauthenticated email-sending routes, and any route mounted without `requireAuth`.
- **Authenticated surfaces**: dashboards, saved analyses, messaging, marketplace actions, exports, studio features, premium tools, and tenant/domain management.
- **Admin surfaces**: routes under `/api/admin*`, blog/SEO admin actions, indexing controls, settings sync, outreach, promo code management, analytics/export endpoints, Service Guy enterprise management routes, and any operator-only booking management or calendar control path.
- **Usually dev-only**: `artifacts/mockup-sandbox/**`.

## Recent Scan Notes

- Legacy route modules require extra scrutiny because some production handlers still trust URL identifiers like `:userId`, `:laundromatId`, `:customerId`, or `:assetId` without re-deriving ownership from the authenticated session.
- Session-establishing auth endpoints should be treated as CSRF-sensitive even when they do not mutate an existing session, because forced-login/session-swap attacks can redirect later user actions into an attacker-controlled account.
- Public upload/publication flows need explicit server-side binding of approved MIME type and final object metadata before an object is made public on the main origin.
- Stripe lifecycle coverage must be reviewed for every paid product separately; revocation gaps can exist even when initial provisioning and primary subscription downgrade paths look correct.

## Threat Categories

### Spoofing

The application supports multiple authentication methods and also has separate privileged admin-style paths. The system must ensure every protected endpoint resolves identity from trusted server-side session state only, that OAuth and magic-link/reset flows cannot be replayed or forced cross-site, and that provider callbacks and webhooks are tied to validated origin/signature data.

### Tampering

Clients can trigger payments, report generation, uploads, public sharing, content publishing, AI-driven workflows, enterprise configuration, and calendar operations. The server must compute authorization, pricing, entitlement, and object visibility itself rather than trusting client-supplied metadata, URLs, file paths, object identifiers, or role hints.

### Information Disclosure

The platform stores user contact details, saved business analyses, uploaded documents, reports, calendar bookings, distributor data, and admin analytics. API responses, public shares, public object routes, logs, and exports must reveal only the intended subset of data. Private object paths and privileged integration data must not become universal read handles.

### Denial of Service

The app exposes public and low-friction endpoints that can trigger email sends, calendar mutations, AI calls, uploads, report generation, and large data operations. Public endpoints must enforce meaningful authentication, rate limits, size limits, and provider call safeguards so anonymous users cannot cheaply exhaust compute, email quotas, AI credits, or business scheduling capacity.

### Elevation of Privilege

This remains the highest-priority category for this codebase because of its wide admin surface and mixed auth implementations. All admin and privileged integration routes must enforce server-side authorization consistently. All user-owned resources, uploads, exports, calendars, enterprise tenants, and purchased assets must be scoped to the authenticated owner. No route should rely on frontend gating, naming conventions like `/admin`, or untrusted request parameters to determine privilege.
