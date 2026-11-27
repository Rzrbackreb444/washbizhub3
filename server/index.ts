
// CRITICAL: This MUST be the first import in this file.
// `server/sentry.ts` calls `Sentry.init()` at module-load time, which means
// it runs before any other import in this file's dep graph evaluates.
// No-op if SENTRY_DSN is unset, so this is safe in dev / unconfigured environments.
import { Sentry, isSentryActive } from "./sentry";

// Global error handlers - prevent transient WebSocket/connection drops from crashing the process.
//
// We swallow ECONNRESET / socket-hang-up errors because they originate from Replit-internal
// services (Neon serverless WebSocket pooling, object storage long-poll) and are operationally
// expected. To preserve a signal in case the rate spikes (e.g. Neon outage), we count them and
// emit a single summary log every N occurrences OR every M minutes if there's any activity.
let econnresetCount = 0;
let lastEconnresetReport = Date.now();
const ECONNRESET_REPORT_THRESHOLD = 100;
const ECONNRESET_REPORT_INTERVAL_MS = 5 * 60 * 1000;

function trackEconnreset(source: 'uncaughtException' | 'unhandledRejection'): void {
  econnresetCount++;
  const now = Date.now();
  const elapsed = now - lastEconnresetReport;
  if (econnresetCount >= ECONNRESET_REPORT_THRESHOLD || elapsed >= ECONNRESET_REPORT_INTERVAL_MS) {
    const rate = (econnresetCount / (elapsed / 1000)).toFixed(2);
    console.warn(
      `[ECONNRESET] swallowed ${econnresetCount} transient network errors in last ` +
      `${Math.round(elapsed / 1000)}s (~${rate}/s) — last source: ${source}`
    );
    if (isSentryActive()) {
      try {
        Sentry.captureMessage(`ECONNRESET surge: ${econnresetCount} in ${Math.round(elapsed / 1000)}s`, {
          level: 'warning',
          tags: { kind: 'econnreset_surge', source },
        });
      } catch {}
    }
    econnresetCount = 0;
    lastEconnresetReport = now;
  }
}

const TRANSIENT_PG_CODES = new Set([
  'ECONNRESET',
  '57P01', // admin_shutdown — Neon idle reaper
  '57P02', // crash_shutdown
  '57P03', // cannot_connect_now
  '08000', // connection_exception
  '08003', // connection_does_not_exist
  '08006', // connection_failure
]);

function isTransientNetworkError(msg: string | undefined, code?: string): boolean {
  if (code && TRANSIENT_PG_CODES.has(code)) return true;
  if (!msg) return false;
  return (
    msg.includes('ECONNRESET') ||
    msg.includes('socket hang up') ||
    msg.includes('socket disconnected') ||
    msg.includes('terminating connection due to administrator command') ||
    msg.includes('Connection terminated unexpectedly') ||
    msg.includes('Client has encountered a connection error')
  );
}

// Typed narrowing — no `any` casts. pg/Neon errors carry a string `code`
// alongside `message`; node networking errors carry a string `code` too
// (NodeJS.ErrnoException). Both are exposed via this shape.
function getErrCode(err: unknown): string | undefined {
  if (err && typeof err === 'object' && 'code' in err) {
    const c = (err as { code?: unknown }).code;
    return typeof c === 'string' ? c : undefined;
  }
  return undefined;
}

process.on('uncaughtException', (err: Error) => {
  if (isTransientNetworkError(err.message, getErrCode(err))) {
    trackEconnreset('uncaughtException');
    return;
  }
  console.error('[FATAL] Uncaught exception:', err);
});

process.on('unhandledRejection', (reason: unknown) => {
  const msg = reason instanceof Error ? reason.message : String(reason);
  if (isTransientNetworkError(msg, getErrCode(reason))) {
    trackEconnreset('unhandledRejection');
    return;
  }
  console.error('[WARN] Unhandled rejection:', reason);
});

import express, { type Request, Response, NextFunction } from "express";
import { isEventProcessed, markEventProcessed } from "./utils/webhook-cache";
import cookieParser from "cookie-parser";
import compression from "compression";
import path from "path";
import { registerRoutes } from "./routes";
import { registerSitemapRoutes } from "./sitemap";
import { registerPosRoutes } from "./pos-routes";
import { registerCustomerPortalRoutes } from "./customer-portal-routes";
import { registerPromoCodeRoutes } from "./promo-code-routes";
import blogRoutes, { adminBlogRoutes, registerSEOMigrationRoute, autoRunSEOMigration } from "./blog-routes";
import feedbackRoutes from "./routes/feedback";
import referralRoutes from "./routes/referrals";
import { registerCommunityRoutes } from "./community-routes";
import { registerCommunityHighlightsRoutes } from "./community-highlights-routes";
import { registerWidgetRoutes } from "./widget-routes";
import { registerGscIndexingRoutes } from "./routes/gsc-indexing";
import { registerSeoAdminRoutes } from "./seo/admin-routes";
import { registerCwvRoutes } from "./seo/cwv-routes";
import { registerClientErrorsRoute } from "./routes/client-errors";
import { registerSquatchyRoutes } from "./squatchy-routes";
// Cloudflare auth removed - using Google OAuth + Email OTP only
import { setupVite, serveStatic, log } from "./vite-wrapper";
import Stripe from "stripe";
import { storage } from "./storage";
import { initializeCacheLayer } from "./cleanbi-cache-layer";
import { notifyPurchase, notifySubscriptionEvent } from "./notifications";
import { 
  sendWelcomeEmail, 
  sendUpgradeConfirmationEmail, 
  sendPaymentFailedEmail, 
  sendRefundConfirmationEmail,
  sendCancellationEmail,
  sendTrialEndingEmail 
} from "./subscription-emails";

  
import { db } from "./db";
import { promoCodes, promoCodeRedemptions, adminActivityLog } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import { sendWeeklyDealDigest } from './deal-digest';
import { runWeeklyWatchlist } from './property-watchlist';

// Activity logging helper
async function logActivity(type: string, description: string, email?: string, metadata?: Record<string, any>) {
  try {
    await db.insert(adminActivityLog).values({
      type,
      description,
      email: email || null,
      metadata: metadata || null,
      tenant: 'washbizhub.com',
    });
  } catch (e: any) {
    console.error('Activity log error:', e.message);
  }
}
import { securityHeaders, sanitizeInput, corsMiddleware, authRateLimiter } from "./security-middleware";
import { globalRateLimiter, aiRateLimiter, exportRateLimiter } from "./middleware/rate-limit";
import { auditLogMiddleware } from "./middleware/audit-log";
import { registerSeoMiddleware } from "./seo-middleware";
import { getSession } from "./replitAuth";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import { CLERK_PROXY_PATH, clerkProxyMiddleware, getClerkProxyHost } from "./middlewares/clerkProxyMiddleware";
import { probeShortCircuitHandler, makeSessionSkipMiddleware } from "./lib/probe-middleware";

const app = express();
app.set('trust proxy', 1);

app.get('/healthz', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: Date.now() });
});

app.get('/__health', (_req, res) => {
  res.status(200).send('ok');
});

// Deploy probe short-circuit. Replit Autoscale + Cloud Run probe `/` by
// default and the `.replit` deployment block doesn't expose a healthcheck
// path override. The SSR `/` handler is DB-bound and can stall during cold
// start while the listen-callback seeders saturate the pool, which is what
// failed the 2026-05-19, 2026-05-22, and 2026-05-22 (second attempt)
// publishes. The SSR catch-all already has a 3s timeout on every lookup
// (see server/vite-wrapper.ts) — this is belt-and-suspenders.
//
// 2026-05-22 promote-failure pass: the UA list above missed the actual probe
// UA Replit Autoscale ships with, and Upstash Redis hitting daily quota made
// every session-middleware call hang past the promote timeout. We now treat
// ANY `GET /` that doesn't accept HTML as a probe (curl, Go HTTP client,
// kube/Cloud probes, etc.) and short-circuit BEFORE session middleware
// touches Redis. Real browsers always send `Accept: text/html` so the
// homepage is unaffected.
//
// 2026-06 visibility fix: search + social crawlers are excluded from the
// short-circuit so OG previews / search-bot crawls always get real SSR HTML.
//
// Implementation is in server/lib/probe-middleware.ts (importable + testable).
// Regression test: server/__tests__/probe-redis-quota.test.ts
app.get('/', probeShortCircuitHandler);

// ── Boot readiness gate ───────────────────────────────────────────────────
// The HTTP socket is opened early (see the server-init IIFE below) so the
// deploy startup probe passes BEFORE the ~13s of synchronous route
// registration. Until registration finishes, answer every non-probe request
// with a retryable 503 instead of a misleading 404 (routes aren't mounted
// yet). All probe paths (`/`, `/healthz`, `/__health`) are already answered
// above and return before reaching this gate, so the probe is never blocked.
// Fail-open: a watchdog flips the flag after 90s so a bug here can never trap
// the app in permanent 503.
let serverReady = false;
const READINESS_WATCHDOG = setTimeout(() => {
  if (!serverReady) {
    console.warn('[BOOT] readiness watchdog fired — forcing serverReady=true');
    serverReady = true;
  }
}, 90_000);
app.use((req, res, next) => {
  if (serverReady) return next();
  if (req.path === '/healthz' || req.path === '/__health') return next();
  res.setHeader('Retry-After', '5');
  return res.status(503).type('text/plain').send('Starting up — retry shortly');
});

// Weekly Deal Digest Scheduler — registered ONCE inside the async server-init
// block below (~line 2208). Two earlier duplicate top-level + listen-callback
// registrations were removed in the May 2026 platform pass to stop sending the
// digest 3x per cycle. Do not re-add a top-level setTimeout here.

// Property Watchlist Scheduler — re-scores every saved owner_property and
// emails subscribers a delta digest. First run after 26h (offset 2h from the
// deal-digest run so they don't pile up); then every 7 days.
setTimeout(async () => {
  try {
    console.log('[Watchlist] Running initial scheduled recompute + digest...');
    await runWeeklyWatchlist();
  } catch (e) {
    console.error('[Watchlist] Initial run failed:', e);
  }

  setInterval(async () => {
    try {
      console.log('[Watchlist] Running weekly scheduled recompute + digest...');
      await runWeeklyWatchlist();
    } catch (e) {
      console.error('[Watchlist] Weekly run failed:', e);
    }
  }, 7 * 24 * 60 * 60 * 1000);
}, 26 * 60 * 60 * 1000);
console.log('[Watchlist] Weekly scheduler registered — first send in 26h');

// Mount Clerk proxy middleware before any body parsers (proxy streams raw bytes)
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

// Initialize session middleware early so all routes have access.
// Wrapped by makeSessionSkipMiddleware (server/lib/probe-middleware.ts) which
// skips '/', '/healthz', and '/__health' — a second line of defence so Redis
// quota exhaustion cannot block the deploy probe even if the layer-1
// short-circuit above is removed.
// Passport was removed after the Clerk migration — no strategies are registered.
app.use(makeSessionSkipMiddleware(getSession()));

// Clerk middleware — validates Clerk session tokens and attaches auth state to req
// Must be mounted after session middleware so session data is available as fallback
app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

// Register SEO middleware for canonical URLs, redirects, and headers
registerSeoMiddleware(app);

// Enable gzip compression for all responses (major performance boost)
app.use(compression({
  level: 6, // Balanced compression level
  threshold: 1024, // Only compress responses > 1KB
  filter: (req, res) => {
    // Don't compress if client doesn't accept it
    if (req.headers['x-no-compression']) {
      return false;
    }
    // Use compression's default filter
    return compression.filter(req, res);
  }
}));

// Add caching headers for static assets
app.use((req, res, next) => {
  const url = req.url;
  const acceptHeader = req.headers.accept || '';
  
  // HTML pages - never cache (users always get latest version after deployments)
  if (acceptHeader.includes('text/html') || url === '/' || (!url.includes('.') && !url.startsWith('/api'))) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  // JavaScript and CSS files (with content hashes) - aggressive caching
  else if (url.match(/\.(js|css)(\?.*)?$/)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
  // Images and fonts - long cache (30 days)
  else if (url.match(/\.(png|jpg|jpeg|gif|ico|svg|webp|woff|woff2|ttf|eot)(\?.*)?$/)) {
    res.setHeader('Cache-Control', 'public, max-age=2592000');
  }
  next();
});

// API response caching with stale-while-revalidate for lightning-fast responses
app.use('/api', (req, res, next) => {
  // Skip caching for mutations and auth endpoints
  if (req.method !== 'GET' || req.url.includes('/auth') || req.url.includes('/webhook')) {
    return next();
  }
  
  // Cache-friendly API endpoints with stale-while-revalidate
  const cacheableEndpoints = [
    '/api/tenant',           // 5 min cache
    '/api/listings',         // 2 min cache
    '/api/equipment-listings', // 2 min cache
    '/api/blog',             // 5 min cache
    '/api/resources',        // 5 min cache
    '/api/templates',        // 10 min cache
    '/api/brokers',          // 5 min cache
    '/api/error-codes',      // 1 hour cache (rarely changes)
  ];
  
  // Set appropriate cache headers based on endpoint
  const fullUrl = '/api' + req.url.split('?')[0];
  if (fullUrl.includes('/error-codes') || fullUrl.includes('/diagnostic-codes')) {
    // Long cache for reference data
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  } else if (fullUrl.includes('/templates') || fullUrl.includes('/tenant')) {
    // Medium cache for semi-static data
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  } else if (cacheableEndpoints.some(ep => fullUrl.startsWith(ep))) {
    // Short cache with revalidation for dynamic listings
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
  } else {
    // Default: no-cache but allow Cloudflare edge caching
    res.setHeader('Cache-Control', 'public, max-age=0, stale-while-revalidate=60');
  }
  
  // Enable Cloudflare edge caching
  res.setHeader('CDN-Cache-Control', 'max-age=60');
  res.setHeader('Cloudflare-CDN-Cache-Control', 'max-age=60');
  
  next();
});

// Serve attached_assets as static files for real listing images
app.use('/attached_assets', express.static(path.join(process.cwd(), 'attached_assets'), {
  maxAge: '30d',
  etag: true,
}));

// Serve listing images from client/public/listings
app.use('/listings', express.static(path.join(process.cwd(), 'client', 'public', 'listings'), {
  maxAge: '30d',
  etag: true,
}));

declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}

// CRITICAL: Stripe webhook MUST use raw body BEFORE global JSON parsing
// This route is registered FIRST to intercept before express.json() middleware
if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("Missing required STRIPE_SECRET_KEY");
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20" as any,
});

// Helper: Sync CLEANBI subscription from Stripe to database.
//
// 2026-05 CONSOLIDATION: CLEANBI is no longer sold as a standalone Stripe
// subscription and the legacy cleanbi* columns have been dropped from the
// users table. This handler is a logged no-op retained so the 5 webhook
// callers below don't have to be edited. Entitlement now derives from
// `subscriptionTier` via getUserCLEANBITier().
async function syncCLEANBISubscription(subscription: Stripe.Subscription) {
  const tierTag = subscription.metadata?.tierId;
  if (tierTag) {
    console.warn(
      `[CLEANBI legacy] subscription event with tierId=${tierTag} (sub ${subscription.id}) ignored — ` +
      `standalone CLEANBI subs deprecated; main subscriptionTier is the source of truth.`
    );
  }
}

// P4.4 — Resend delivery webhook. Must be registered with express.raw() BEFORE
// the JSON body parser so we can verify the svix-style signature against the
// exact bytes Resend signed. Returns 503 if RESEND_WEBHOOK_SECRET is unset.
import { handleResendWebhook } from "./routes/resend-webhook";
app.post("/api/webhooks/resend", express.raw({ type: 'application/json' }), handleResendWebhook);

app.post("/api/webhooks/stripe", express.raw({ type: 'application/json' }), async (req, res) => {
  // SECURITY: Strictly require webhook secret - reject all requests without valid signature
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret || !webhookSecret.startsWith('whsec_')) {
    console.error('❌ CRITICAL: STRIPE_WEBHOOK_SECRET not configured or invalid');
    return res.status(500).send("Webhook secret not configured");
  }

  const sig = req.headers["stripe-signature"];
  if (!sig) {
    console.error('❌ Webhook rejected: No stripe-signature header');
    return res.status(400).send("No signature");
  }

  let event;
  try {
    // req.body is now a Buffer because of express.raw()
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err: any) {
    console.error(`❌ Webhook signature verification failed: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // ==================== WEBHOOK EVENT HANDLERS ====================
  
  // Idempotency check - prevent duplicate processing of the same event.
  // We DEFER markEventProcessed until after the handler succeeds so that a
  // transient failure (DB blip, Stripe API timeout inside fulfillment, email
  // outage) lets Stripe retry the webhook instead of permanently dropping
  // fulfillment. The actual fulfillment helpers are individually idempotent
  // (CAS-style row updates + first-fulfillment guards on emails), so a retry
  // that partially succeeded the first time is safe.
  if (await isEventProcessed(event.id)) {
    console.log(`↩️ Skipping already processed event: ${event.id} (${event.type})`);
    return res.json({ received: true, duplicate: true });
  }
  
  try {
    // Cart abandonment — Stripe `checkout.session.expired`. We persist a
    // recovery row (idempotent on session_id) and enqueue a BullMQ job with
    // a ~10min delay. The worker handles suppression (already-purchased /
    // unsubscribed / no-email), the wrapEmail() shell, and a fresh-checkout
    // CTA. Webhook ack stays sub-50ms regardless of Resend / Redis health.
    if (event.type === "checkout.session.expired") {
      const session = event.data.object as Stripe.Checkout.Session;
      try {
        const { recordExpiredCheckout } = await import("./lib/cart-abandonment-recovery");
        const { enqueueRecoveryJob } = await import("./queues/cart-abandonment-queue");
        // Persist FIRST. If this throws (DB hiccup), we do NOT
        // markEventProcessed and we return non-2xx so Stripe retries.
        // markEventProcessed only happens AFTER successful persistence,
        // so a transient failure cannot silently drop the event.
        const record = await recordExpiredCheckout(session);
        if (record && record.created && record.hasEmail) {
          enqueueRecoveryJob(session.id).catch((err) =>
            console.error("[cart-recovery] enqueue background error:", err?.message || err),
          );
          console.log(
            `[cart-recovery] Queued ${record.productKey} recovery for ${record.email} (session ${session.id})`,
          );
        } else if (record && record.created && !record.hasEmail) {
          console.log(`[cart-recovery] Persisted no-email expired session ${session.id} (suppressed)`);
        } else if (record && !record.created) {
          console.log(`[cart-recovery] Duplicate expired event for ${session.id} — already persisted`);
        }
        // Only mark processed after successful persist (or non-eligible).
        try {
          await markEventProcessed(event.id, event.type);
        } catch {}
        return res.status(200).json({ received: true, type: "checkout.session.expired" });
      } catch (err: any) {
        console.error("[cart-recovery] persistence FAILED — returning 500 for Stripe retry:", err?.message || err);
        return res.status(500).json({
          received: false,
          type: "checkout.session.expired",
          error: "persistence_failed",
        });
      }
    }

    // Handle checkout session completion (one-time purchases)
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const metadata = session.metadata;

      // Cancel any scheduled cart-abandonment emails for this session — the
      // user finished checkout, so the 1h + 24h nag jobs should NOT fire.
      // Fire-and-forget; queue hiccup must not break webhook ack.
      try {
        const { cancelCartAbandonment } = await import('./queues/cart-abandonment-queue');
        cancelCartAbandonment(session.id).catch(() => {});
      } catch {}

      // Opportunistic backfill: ANY checkout that completes with an email +
      // customer id should attempt to link that Stripe customer to a matching
      // user row. Runs even when metadata.userId is missing (guest checkouts).
      try {
        const { linkStripeCustomerToUserByEmail } = await import("./lib/link-stripe-customer");
        await linkStripeCustomerToUserByEmail(
          (session.customer as string) || null,
          session.customer_email || metadata?.userEmail || null,
        );
      } catch (linkErr: any) {
        console.error(`⚠️ checkout link backfill skipped: ${linkErr?.message}`);
      }

      if (!metadata) {
        return res.status(200).json({ received: true });
      }

      const paymentIntentId = session.payment_intent as string;
      const amountTotal = session.amount_total || 0; // in cents

      // Funnel telemetry — closes the loop on click → checkout_session_created.
      // Fire-and-forget so a logging hiccup can't make Stripe retry the webhook.
      try {
        const { logPurchaseCompleted } = await import("./lib/analytics-events");
        logPurchaseCompleted({
          product: metadata.product || metadata.type || "unknown",
          amountCents: amountTotal,
          currency: session.currency || "usd",
          userId: metadata.userId || null,
          stripeSessionId: session.id,
          email: session.customer_email || metadata.userEmail || metadata.email || null,
          funnel: metadata.funnel || null,
        });
      } catch {}

      // Pricing-experiment attribution: if this checkout was bucketed into an
      // experiment variant at create time, log the paid event so the readout
      // can compute paid conversion rate, RPV, and AOV per variant. Read the
      // attribution from session.metadata (stamped in /api/create-subscription)
      // — fire-and-forget so a logging failure can't cause a webhook retry.
      try {
        let experimentId: number | null = null;
        let variantSlug: string | null = null;
        const expIdRaw = metadata.pricingExperimentId;
        const variantSlugMeta = metadata.pricingVariantSlug;
        if (expIdRaw && variantSlugMeta) {
          const parsed = Number(expIdRaw);
          if (Number.isInteger(parsed) && parsed > 0) {
            experimentId = parsed;
            variantSlug = variantSlugMeta;
          }
        }
        // Fallback: if Stripe stripped/dropped our metadata (rare, but seen on
        // very long metadata payloads or replays), look up the checkout_started
        // event we wrote at session creation time — that row is keyed by the
        // Stripe session id and carries the same attribution.
        if (!experimentId || !variantSlug) {
          const { findEventBySessionId } = await import("./lib/pricing-experiments");
          const fallback = await findEventBySessionId(session.id);
          if (fallback) {
            experimentId = fallback.experimentId;
            variantSlug = fallback.variantSlug;
          }
        }
        if (experimentId && variantSlug) {
          const { recordEvent } = await import("./lib/pricing-experiments");
          void recordEvent({
            experimentId,
            variantSlug,
            eventType: "checkout_paid",
            userId: (metadata.userId && metadata.userId !== "null") ? metadata.userId : null,
            surface: "pricing_page",
            tierId: metadata.tierId || metadata.tier || null,
            intervalKey: (metadata.billingInterval === "year" ? "year"
              : metadata.billingInterval === "month" ? "month" : null),
            amountCents: amountTotal,
            stripeSessionId: session.id,
            metadata: { mode: session.mode, customerEmail: session.customer_email ?? null },
          });
        }
      } catch (expErr: any) {
        console.error(`⚠️ pricing-exp checkout_paid log skipped: ${expErr?.message}`);
      }

      // Track promo code redemption if applicable
      if (session.total_details?.breakdown?.discounts && session.total_details.breakdown.discounts.length > 0) {
        try {
          const discount = session.total_details.breakdown.discounts[0];
          const promotionCode = discount.discount?.promotion_code;
          
          if (promotionCode && typeof promotionCode === 'string') {
            // Find our promo code by Stripe promotion code ID
            const [promoCode] = await db.select()
              .from(promoCodes)
              .where(eq(promoCodes.stripePromotionCodeId, promotionCode))
              .limit(1);
            
            if (promoCode) {
              const originalAmount = (session.amount_subtotal || 0);
              const discountAmount = (session.total_details?.amount_discount || 0);
              
              // Record the redemption
              await db.insert(promoCodeRedemptions).values({
                promoCodeId: promoCode.id,
                userId: metadata?.userId || null,
                email: session.customer_email || metadata?.userEmail || 'unknown',
                productType: metadata?.type || 'unknown',
                originalAmount,
                discountAmount,
                finalAmount: amountTotal,
                stripeCheckoutSessionId: session.id,
                stripePaymentIntentId: paymentIntentId,
              });

              // Increment redemption count
              await db.update(promoCodes)
                .set({ 
                  currentRedemptions: sql`${promoCodes.currentRedemptions} + 1`,
                  updatedAt: new Date(),
                })
                .where(eq(promoCodes.id, promoCode.id));

              console.log(`✅ Promo code ${promoCode.code} redeemed by ${session.customer_email}`);
              
              // Log activity
              await logActivity('promo_redemption', `Promo code ${promoCode.code} redeemed`, session.customer_email || undefined, {
                promoCode: promoCode.code,
                discountAmount: discountAmount / 100,
                originalAmount: originalAmount / 100,
                finalAmount: amountTotal / 100,
              });
            }
          }
        } catch (promoError: any) {
          console.error(`⚠️ Failed to track promo code: ${promoError.message}`);
          // Don't fail the webhook - promo tracking is non-critical
        }
      }

      // Course purchase
      if (metadata.type === "course_purchase") {
        try {
          const existing = await storage.getEnrollment(metadata.userId, metadata.courseId);
          if (existing) {
            console.log(`⚠️  Enrollment already exists for user ${metadata.userId} in course ${metadata.courseId} (idempotent)`);
            return res.json({ received: true });
          }

          await storage.createEnrollment({
            userId: metadata.userId,
            courseId: metadata.courseId,
            stripePaymentId: paymentIntentId,
            currentLessonId: null,
            completedLessons: [],
            lastAccessedAt: null,
          });
          console.log(`✅ Enrollment created for user ${metadata.userId} in course ${metadata.courseId}`);
          
          // Log activity
          await logActivity('purchase', `Course purchased: ${metadata.courseName || 'Course'}`, session.customer_email || metadata.userEmail || undefined, {
            type: 'course',
            courseId: metadata.courseId,
            courseName: metadata.courseName,
            amount: amountTotal / 100,
          });
          
          // Send purchase notification
          await notifyPurchase({
            type: 'course',
            productName: metadata.courseName || 'Course',
            amount: amountTotal,
            customerEmail: session.customer_email || metadata.userEmail,
          });
        } catch (error: any) {
          console.error(`❌ Failed to create enrollment: ${error.message}`);
        }
      }

      // Book purchase
      if (metadata.type === "book_purchase") {
        try {
          const existing = await storage.getUserBookAccess(metadata.userId);
          if (existing) {
            console.log(`⚠️  Book access already exists for user ${metadata.userId} (idempotent)`);
            return res.json({ received: true });
          }

          await storage.createBookAccess({
            userId: metadata.userId,
            stripePaymentId: paymentIntentId,
          });
          console.log(`✅ Book access granted to user ${metadata.userId}`);
          
          // Log activity
          await logActivity('purchase', `Book purchased: ${metadata.bookTitle || 'Laundromat Bible'}`, session.customer_email || metadata.userEmail || undefined, {
            type: 'book',
            bookTitle: metadata.bookTitle,
            amount: amountTotal / 100,
          });
          
          // Send purchase notification
          await notifyPurchase({
            type: 'book',
            productName: metadata.bookTitle || 'Laundromat Bible',
            amount: amountTotal,
            customerEmail: session.customer_email || metadata.userEmail,
          });
        } catch (error: any) {
          console.error(`❌ Failed to grant book access: ${error.message}`);
        }
      }

      // Template Vault purchase
      if (metadata.type === "template_purchase" && metadata.templateId) {
        try {
          const { handleTemplatePurchaseWebhook } = await import("./template-vault-routes");
          await handleTemplatePurchaseWebhook(session);
          
          // Log activity
          await logActivity('purchase', `Template purchased: ${metadata.templateSlug}`, session.customer_email || metadata.userEmail || undefined, {
            type: 'template',
            templateId: metadata.templateId,
            templateSlug: metadata.templateSlug,
            amount: amountTotal / 100,
          });
          
          // Send purchase notification
          await notifyPurchase({
            type: 'template',
            productName: metadata.templateSlug || 'Template',
            amount: amountTotal,
            customerEmail: session.customer_email || metadata.userEmail,
          });
          
          console.log(`✅ Template purchase processed: ${metadata.templateSlug} for user ${metadata.userId}`);
        } catch (error: any) {
          console.error(`❌ Failed to process template purchase: ${error.message}`);
        }
      }

      // Doctrine Academy purchase ($499 one-time)
      if (metadata.type === "doctrine_academy") {
        try {
          const { fulfillDoctrineAcademyOrder } = await import("./routes/doctrine-academy");
          await fulfillDoctrineAcademyOrder(session);
          
          await logActivity('purchase', 'Doctrine Academy enrolled', session.customer_email || metadata.userEmail || undefined, {
            type: 'doctrine_academy',
            amount: amountTotal / 100,
          });
          
          await notifyPurchase({
            type: 'course',
            productName: 'The Laundromat Doctrine Academy',
            amount: amountTotal,
            customerEmail: session.customer_email || metadata.userEmail,
          });
          
          console.log(`✅ Doctrine Academy enrollment processed for user ${metadata.userId}`);
        } catch (error: any) {
          console.error(`❌ Failed to process Doctrine Academy enrollment: ${error.message}`);
        }
      }

      // SiteScore API self-serve subscription — provision tenant + key + email
      if (metadata.product === "sitescore_api") {
        try {
          const { provisionSitescoreApiAccess } = await import("./sitescore-checkout");
          const { sendEmail } = await import("./resend-client");
          const tier = (metadata.tier || "starter") as "starter" | "professional" | "enterprise";
          const email = metadata.email || session.customer_email || "";
          if (!email) {
            console.error("[sitescore_api] webhook missing email — cannot provision");
          } else {
            const result = await provisionSitescoreApiAccess({
              email,
              tier,
              businessName: metadata.businessName || undefined,
              stripeSessionId: session.id,
              stripeCustomerId: (session.customer as string) || null,
            });
            if (result) {
              const docsUrl = `${process.env.PUBLIC_API_BASE_URL || "https://washbizhub.com"}/api/docs`;
              await sendEmail({
                to: email,
                subject: `Your SiteScore API key (${tier})`,
                html: `<div style="font-family:system-ui;max-width:560px;margin:0 auto;padding:24px;background:#0A1628;color:#fff;border-radius:12px">
<h1 style="color:#C8A661;font-size:24px;margin:0 0 16px">Welcome to SiteScore API.</h1>
<p style="line-height:1.6;color:rgba(255,255,255,.85)">Your <strong>${tier}</strong> plan is active. Your API key:</p>
<pre style="background:#000;padding:16px;border-radius:8px;color:#2BB5B2;overflow-x:auto;font-size:13px;word-break:break-all">${result.apiKey}</pre>
<p style="line-height:1.6;color:rgba(255,255,255,.7);font-size:14px">⚠️ This is the only time we'll show you this key in plaintext. Store it in your secret manager.</p>
<h3 style="color:#C8A661;margin-top:24px;font-size:16px">Try it now:</h3>
<pre style="background:#000;padding:16px;border-radius:8px;color:#fff;overflow-x:auto;font-size:12px">curl -X POST https://washbizhub.com/api/v1/sitescore/score \\
  -H "Authorization: Bearer ${result.apiKey.slice(0, 24)}..." \\
  -H "Content-Type: application/json" \\
  -d '{"address":"3400 N Lincoln Ave, Chicago, IL","useCase":"laundromat"}'</pre>
<p style="line-height:1.6"><a href="${docsUrl}" style="color:#2BB5B2">Full API docs →</a></p>
</div>`,
                text: `Welcome to SiteScore API.\n\nYour ${tier} plan is active.\nYour API key: ${result.apiKey}\n\n⚠️ This is the only time we'll show you this key. Store it securely.\n\nDocs: ${docsUrl}`,
              }).catch((err) => console.error("[sitescore_api] email send failed:", err?.message));
              await logActivity('purchase', `SiteScore API ${tier} plan provisioned`, email, {
                type: 'sitescore_api',
                tier,
                tenantId: result.tenantId,
                amount: amountTotal / 100,
              });
              console.log(`✅ SiteScore API ${tier} provisioned for ${email}`);
            }
          }
        } catch (error: any) {
          console.error(`❌ Failed to provision SiteScore API access:`, error?.message || error);
        }
      }

      // Forensic Investor Academy purchase
      if (metadata.productType === "forensic_academy") {
        try {
          const { fulfillForensicAcademyOrder } = await import("./routes/forensic-academy");
          await fulfillForensicAcademyOrder(session);
          
          // Log activity
          await logActivity('purchase', 'Forensic Investor Academy enrolled', session.customer_email || metadata.userEmail || undefined, {
            type: 'forensic_academy',
            courseId: metadata.courseId,
            amount: amountTotal / 100,
          });
          
          // Send purchase notification
          await notifyPurchase({
            type: 'course',
            productName: 'WBH Forensic Investor Academy',
            amount: amountTotal,
            customerEmail: session.customer_email || metadata.userEmail,
          });
          
          console.log(`✅ Forensic Academy enrollment processed for user ${metadata.userId}`);
        } catch (error: any) {
          console.error(`❌ Failed to process Forensic Academy enrollment: ${error.message}`);
        }
      }

      // Academy bundle purchase (all 4 certification levels)
      if (metadata.type === "academy_bundle") {
        try {
          const courseIds = (metadata.courseIds || "academy-level-1,academy-level-2,academy-level-3,academy-level-4").split(",");
          for (const courseId of courseIds) {
            const existing = await storage.getEnrollment(metadata.userId, courseId.trim());
            if (!existing) {
              await storage.createEnrollment({
                userId: metadata.userId,
                courseId: courseId.trim(),
                stripePaymentId: paymentIntentId,
                currentLessonId: null,
                completedLessons: [],
                lastAccessedAt: null,
              });
            }
          }
          
          await logActivity('purchase', 'Academy Bundle purchased (all 4 levels)', session.customer_email || metadata.userEmail || undefined, {
            type: 'academy_bundle',
            courseIds: metadata.courseIds,
            amount: amountTotal / 100,
          });
          
          await notifyPurchase({
            type: 'course',
            productName: 'Laundry Tech Academy - Complete Bundle',
            amount: amountTotal,
            customerEmail: session.customer_email || metadata.userEmail,
          });
          
          console.log(`✅ Academy bundle enrollment processed for user ${metadata.userId} (${courseIds.length} courses)`);
        } catch (error: any) {
          console.error(`❌ Failed to process academy bundle: ${error.message}`);
        }
      }

      // Calculator marketplace purchase
      if (metadata.type === "calculator_purchase" && metadata.calculatorId) {
        try {
          const { calculatorPurchases } = await import("@shared/schema");
          const { db } = await import("./db");
          const { eq: eqOp } = await import("drizzle-orm");
          
          const existingPurchase = await db.select({ id: calculatorPurchases.id })
            .from(calculatorPurchases)
            .where(eqOp(calculatorPurchases.stripeSessionId, session.id))
            .limit(1);
          
          if (existingPurchase.length > 0) {
            console.log(`⚠️ Calculator purchase already recorded for session ${session.id}`);
          } else {
          const priceInCents = amountTotal;
          const platformFee = Math.round(priceInCents * 0.20);
          const creatorEarnings = priceInCents - platformFee;
          
          await db.insert(calculatorPurchases).values({
            calculatorId: metadata.calculatorId,
            buyerId: metadata.buyerId,
            creatorId: metadata.creatorId,
            amount: (priceInCents / 100).toFixed(2),
            platformFee: (platformFee / 100).toFixed(2),
            creatorEarnings: (creatorEarnings / 100).toFixed(2),
            stripeSessionId: session.id,
            stripePaymentIntentId: paymentIntentId,
            status: "completed",
          });
          
          await logActivity('purchase', 'Calculator template purchased', session.customer_email || undefined, {
            type: 'calculator_purchase',
            calculatorId: metadata.calculatorId,
            amount: amountTotal / 100,
          });
          
          await notifyPurchase({
            type: 'product',
            productName: 'Calculator Template',
            amount: amountTotal,
            customerEmail: session.customer_email,
          });
          
          console.log(`✅ Calculator purchase recorded: ${metadata.calculatorId} by ${metadata.buyerId}`);

          // Send receipt ONLY on first-insert (i.e. inside this else-branch where
          // dedupe didn't hit). On webhook replay `existingPurchase.length > 0`
          // and we skip the email — the buyer already received it on the first
          // delivery.
          const calcBuyerEmail = session.customer_email || session.customer_details?.email || null;
          if (calcBuyerEmail) {
            try {
              const baseUrl = process.env.BASE_URL
                || (process.env.REPLIT_DEV_DOMAIN ? (process.env.REPLIT_DEV_DOMAIN.startsWith("http") ? process.env.REPLIT_DEV_DOMAIN : `https://${process.env.REPLIT_DEV_DOMAIN}`) : "https://washbizhub.com");
              const { sendPaidProductReceiptEmail } = await import("./email/paid-product-receipt");
              await sendPaidProductReceiptEmail({
                to: calcBuyerEmail,
                productName: "Calculator Template",
                productSubtitle: "Lifetime access on your account",
                ctaLabel: "Open Calculator",
                ctaUrl: `${baseUrl}/calculator-marketplace`,
                bodyText: `Your calculator template purchase is complete. Open it anytime from the WashBizHub Calculator Marketplace — full access on your account.`,
                secondaryLink: {
                  title: "Bundle every tool with Pro",
                  description: "Pro unlocks unlimited CLEANBI scores, competitor mapping for any address, every calculator, the My Laundromat dashboard, and Service Guy AI for $149/mo.",
                  label: "Compare Pro plans",
                  url: `${baseUrl}/pricing`,
                },
                amountCents: amountTotal,
                source: "calculator_purchase",
              });
            } catch (mailErr: any) {
              console.error(`[calculator] Email send failed:`, mailErr?.message || mailErr);
            }
          }
          }
        } catch (error: any) {
          console.error(`❌ Failed to process calculator purchase: ${error.message}`);
        }
      }

      // CLEANBI Location Intelligence Report purchase
      if (metadata.type === "cleanbi_report") {
        try {
          const { reportPurchases } = await import("@shared/schema");
          const { db } = await import("./db");
          
          await db.insert(reportPurchases).values({
            email: session.customer_email || metadata.email || "unknown",
            reportType: "cleanbi_location",
            reportContext: { address: metadata.address || "" },
            amount: amountTotal,
            stripeSessionId: session.id,
            stripePaymentIntentId: paymentIntentId,
            status: "completed",
          });
          
          await logActivity('purchase', 'CLEANBI Location Report purchased', session.customer_email || undefined, {
            type: 'cleanbi_report',
            address: metadata.address,
            amount: amountTotal / 100,
          });
          
          await notifyPurchase({
            type: 'report',
            productName: 'CLEANBI Location Intelligence Report',
            amount: amountTotal,
            customerEmail: session.customer_email,
          });
          
          console.log(`✅ CLEANBI report purchase recorded for ${metadata.address?.substring(0, 50)}`);
        } catch (error: any) {
          console.error(`❌ Failed to process CLEANBI report purchase: ${error.message}`);
        }
      }

      // CLEANBI Public API — subscription tier purchase (basic/pro/enterprise).
      // Provisions or upgrades the buyer's CLEANBI-API tenant and mints a
      // default API key with cleanbi:* permissions on first purchase.
      if (metadata.type === "cleanbi_api_subscription") {
        try {
          const { handleCleanbiApiSubscription } = await import("./cleanbi-api-routes");
          await handleCleanbiApiSubscription(session);
          await logActivity('purchase', `CLEANBI API subscription: ${metadata.tierId}`, session.customer_email || undefined, {
            type: 'cleanbi_api_subscription',
            tierId: metadata.tierId,
            billingCycle: metadata.billingCycle,
            amount: amountTotal / 100,
          });
          await notifyPurchase({
            type: 'subscription',
            productName: `CLEANBI API — ${metadata.tierId}`,
            amount: amountTotal,
            customerEmail: session.customer_email,
          });
        } catch (error: any) {
          console.error(`❌ CLEANBI API subscription fulfillment failed: ${error.message}`);
        }
      }

      // CLEANBI Public API — credit-pack top-up (one-time payment).
      if (metadata.type === "cleanbi_api_credits") {
        try {
          const { handleCleanbiApiCreditPack } = await import("./cleanbi-api-routes");
          await handleCleanbiApiCreditPack(session);
          await logActivity('purchase', `CLEANBI API credits: ${metadata.credits}`, session.customer_email || undefined, {
            type: 'cleanbi_api_credits',
            packId: metadata.packId,
            credits: metadata.credits,
            amount: amountTotal / 100,
          });
          await notifyPurchase({
            type: 'report',
            productName: `CLEANBI API — ${metadata.credits} credits`,
            amount: amountTotal,
            customerEmail: session.customer_email,
          });
        } catch (error: any) {
          console.error(`❌ CLEANBI API credit pack fulfillment failed: ${error.message}`);
        }
      }

      // WashBizHub Pro Consulting purchase
      if (metadata.type === "consultation_council") {
        try {
          await logActivity('purchase', `WashBizHub Pro Consulting purchased: ${metadata.tierName || 'Pro Consulting'}`, session.customer_email || undefined, {
            type: 'consultation_council',
            tierId: metadata.tierId,
            tierName: metadata.tierName,
            address: metadata.address,
            amount: amountTotal / 100,
          });
          
          await notifyPurchase({
            type: 'consultation',
            productName: `WashBizHub Pro Consulting - ${metadata.tierName || 'Premium'}`,
            amount: amountTotal,
            customerEmail: session.customer_email,
          });
          
          console.log(`✅ Consultation council purchase recorded: tier ${metadata.tierId}`);
        } catch (error: any) {
          console.error(`❌ Failed to process consultation purchase: ${error.message}`);
        }
      }

      // Design consulting order fulfillment
      if (metadata.type === "design_consulting" && metadata.orderId) {
        try {
          const { designOrders } = await import("@shared/schema");
          const { db } = await import("./db");
          const { eq } = await import("drizzle-orm");
          
          await db.update(designOrders)
            .set({ 
              paymentStatus: "paid",
              stripePaymentIntentId: paymentIntentId,
            })
            .where(eq(designOrders.id, metadata.orderId));
          
          await logActivity('purchase', `Design consulting order paid: ${metadata.orderNumber || metadata.orderId}`, session.customer_email || undefined, {
            type: 'design_consulting',
            orderId: metadata.orderId,
            orderNumber: metadata.orderNumber,
            serviceKey: metadata.serviceKey,
            amount: amountTotal / 100,
          });
          
          await notifyPurchase({
            type: 'service',
            productName: `Design Consulting - ${metadata.serviceKey || 'Custom'}`,
            amount: amountTotal,
            customerEmail: session.customer_email,
          });
          
          console.log(`✅ Design consulting order ${metadata.orderNumber} marked as paid`);
        } catch (error: any) {
          console.error(`❌ Failed to process design consulting payment: ${error.message}`);
        }
      }

      // Vendor product purchase - track commission
      if (metadata.type === "product_purchase" && metadata.productId) {
        try {
          const product = await storage.getVendorProduct(metadata.productId);
          if (!product) {
            console.error(`❌ Product ${metadata.productId} not found`);
            return res.json({ received: true });
          }

          const store = await storage.getVendorStore(product.storeId);
          if (!store) {
            console.error(`❌ Store ${product.storeId} not found`);
            return res.json({ received: true });
          }

          // Calculate commission (platform takes 10%, vendor gets 90%)
          const platformCommissionRate = 10; // 10%
          const totalAmount = amountTotal / 100; // convert from cents to dollars
          const platformCommission = totalAmount * (platformCommissionRate / 100);
          const vendorPayout = totalAmount - platformCommission;

          // Update product sales count
          const currentSales = product.sales || 0;
          await storage.updateVendorProduct(metadata.productId, {
            sales: currentSales + 1,
          });

          // TODO: Create commission record and payout tracking in database
          console.log(`✅ Product sale tracked: ${metadata.productId}, Platform: $${platformCommission.toFixed(2)}, Vendor: $${vendorPayout.toFixed(2)}`);
        } catch (error: any) {
          console.error(`❌ Failed to track product sale: ${error.message}`);
        }
      }
      
      // Listing subscription - Premium tier activation
      if (metadata.type === "listing_subscription" && metadata.listingId && metadata.tierId) {
        try {
          const listing = await storage.getListing(metadata.listingId);
          if (!listing) {
            console.error(`❌ Listing ${metadata.listingId} not found`);
            return res.json({ received: true });
          }
          
          // Tier benefit limits
          const tierBenefits: Record<string, { mediaLimit: number; videoLimit: number; featured: boolean; prioritySearch: boolean }> = {
            basic: { mediaLimit: 15, videoLimit: 2, featured: false, prioritySearch: false },
            showcase: { mediaLimit: 30, videoLimit: 5, featured: true, prioritySearch: true },
            diamond: { mediaLimit: 999, videoLimit: 20, featured: true, prioritySearch: true },
          };
          
          const benefits = tierBenefits[metadata.tierId] || tierBenefits.basic;
          const subscriptionId = session.subscription as string;
          
          // Update listing with subscription info
          await storage.updateListing(metadata.listingId, {
            subscriptionTier: metadata.tierId,
            stripeSubscriptionId: subscriptionId,
            subscriptionStartDate: new Date(),
            subscriptionEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
            mediaLimit: benefits.mediaLimit,
            videoLimit: benefits.videoLimit,
            featured: benefits.featured,
            prioritySearch: benefits.prioritySearch,
          });
          
          console.log(`✅ Listing ${metadata.listingId} upgraded to ${metadata.tierId} tier`);
          
          // Send notification
          await notifyPurchase({
            type: 'subscription',
            productName: `Listing ${metadata.tierId.charAt(0).toUpperCase() + metadata.tierId.slice(1)} Tier`,
            amount: amountTotal,
            interval: 'month',
            customerEmail: session.customer_email || undefined,
          });

          const tierAutomation = async () => {
            try {
              const { generateListingBlog, submitToIndexNow, submitToGoogleIndexing, generateSocialCards } = await import("./visibility-automation");
              const baseUrl = process.env.BASE_URL || 'https://washbizhub.com';
              const listingUrl = `${baseUrl}/listing/${listing.slug || listing.id}`;
              const listingData = {
                id: listing.id,
                title: listing.title || 'Laundromat Listing',
                description: listing.description,
                city: listing.city,
                state: listing.region || listing.state,
                price: listing.priceOriginal || listing.priceInUSD || listing.price,
                brokerName: listing.brokerName,
              };

              if (metadata.tierId === 'showcase' || metadata.tierId === 'diamond') {
                console.log(`🚀 Running Showcase automation for listing ${listing.id}`);
                await submitToIndexNow(listingUrl);
                await generateSocialCards(listingData);
              }

              if (metadata.tierId === 'diamond') {
                console.log(`💎 Running Diamond automation for listing ${listing.id}`);
                const blog = await generateListingBlog(listingData);
                const { db: dbConn } = await import("./db");
                const { blogPosts } = await import("@shared/schema");
                const [savedBlog] = await dbConn.insert(blogPosts).values({
                  title: blog.title,
                  slug: blog.slug,
                  content: blog.content,
                  excerpt: blog.excerpt,
                  metaTitle: blog.metaTitle,
                  metaDescription: blog.metaDescription,
                  category: 'listings',
                  authorName: 'WashBizHub AI',
                  published: true,
                  tenantId: listing.tenantId,
                  sourceListingId: listing.id,
                }).returning();

                if (savedBlog) {
                  const blogUrl = `${baseUrl}/blog/${blog.slug}`;
                  await submitToIndexNow(blogUrl);
                  console.log(`✅ Auto-blog created: ${blog.title}`);
                }

                await submitToGoogleIndexing(listingUrl);
                console.log(`✅ Diamond automation complete for listing ${listing.id}`);
              }
            } catch (autoErr: any) {
              console.error(`⚠️ Tier automation error (non-blocking): ${autoErr.message}`);
            }
          };
          tierAutomation();
        } catch (error: any) {
          console.error(`❌ Failed to activate listing subscription: ${error.message}`);
        }
      }
      
      // Visibility add-on purchase - Trigger fulfillment automation
      if (metadata.type === "visibility_addon" && metadata.listingId && metadata.addOnId) {
        try {
          const { db } = await import("./db");
          const { listings, visibilityOrders, visibilityJobs } = await import("@shared/schema");
          const { eq, and } = await import("drizzle-orm");
          
          const listingId = metadata.listingId;
          const addOnId = metadata.addOnId;
          const addOnSlug = metadata.addOnSlug || '';
          const addOnName = metadata.addOnName || 'Visibility Add-on';
          const durationDays = parseInt(metadata.durationDays || '30');
          
          // Update order status to paid — gate on `status != 'paid'` so webhook
          // replays don't re-trigger fulfillment, jobs creation, or receipt email.
          const [updatedOrder] = await db.update(visibilityOrders)
            .set({
              status: 'paid',
              stripePaymentIntentId: paymentIntentId,
              activatedAt: new Date(),
              expiresAt: new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000),
            })
            .where(and(
              eq(visibilityOrders.stripeCheckoutSessionId, session.id),
              ne(visibilityOrders.status, 'paid'),
            ))
            .returning();

          if (!updatedOrder) {
            console.log(`[visibility-addon] webhook replay ignored — order for session ${session.id} already paid (or not found)`);
            return res.json({ received: true });
          }
          
          console.log(`✅ Visibility order ${updatedOrder.id} marked as paid`);
          
          // Schedule fulfillment jobs based on add-on features
          const jobsToCreate: { jobType: string; orderId: string; listingId: string }[] = [];
          
          if (metadata.includesCarousel === 'true') {
            jobsToCreate.push({ jobType: 'carousel', orderId: updatedOrder.id, listingId });
          }
          if (metadata.includesAutoBlog === 'true') {
            jobsToCreate.push({ jobType: 'auto-blog', orderId: updatedOrder.id, listingId });
          }
          if (metadata.includesIndexNow === 'true') {
            jobsToCreate.push({ jobType: 'index-now', orderId: updatedOrder.id, listingId });
          }
          if (metadata.includesGoogleIndexing === 'true') {
            jobsToCreate.push({ jobType: 'google-indexing', orderId: updatedOrder.id, listingId });
          }
          if (metadata.includesSocialCards === 'true') {
            jobsToCreate.push({ jobType: 'social-cards', orderId: updatedOrder.id, listingId });
          }
          
          // Insert all fulfillment jobs
          if (jobsToCreate.length > 0) {
            await db.insert(visibilityJobs).values(jobsToCreate);
            console.log(`📋 Created ${jobsToCreate.length} visibility fulfillment jobs for order ${updatedOrder.id}`);
          }
          
          // Immediately fulfill carousel (toggle flag) if included
          if (metadata.includesCarousel === 'true') {
            await db.update(listings)
              .set({ 
                carouselFeatured: true,
                featured: true,
                carouselExpiresAt: new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000),
              })
              .where(eq(listings.id, listingId));
            console.log(`🎠 Carousel feature enabled for listing ${listingId}`);
          }
          
          // Log activity
          await logActivity('visibility_purchase', `Visibility add-on purchased: ${addOnName}`, session.customer_email || metadata.userEmail || undefined, {
            type: 'visibility_addon',
            addOnId,
            addOnName,
            listingId,
            amount: amountTotal / 100,
            jobsCreated: jobsToCreate.length,
          });
          
          // Send notification
          await notifyPurchase({
            type: 'visibility_addon',
            productName: addOnName,
            amount: amountTotal,
            customerEmail: session.customer_email || metadata.userEmail,
          });
          
          console.log(`✅ Visibility add-on ${addOnName} activated for listing ${listingId}`);

          // Send branded receipt to the buyer with a link to manage the listing.
          const visBuyerEmail = session.customer_email || metadata.userEmail || null;
          if (visBuyerEmail) {
            try {
              const baseUrl = process.env.BASE_URL
                || (process.env.REPLIT_DEV_DOMAIN ? (process.env.REPLIT_DEV_DOMAIN.startsWith("http") ? process.env.REPLIT_DEV_DOMAIN : `https://${process.env.REPLIT_DEV_DOMAIN}`) : "https://washbizhub.com");
              const { sendPaidProductReceiptEmail } = await import("./email/paid-product-receipt");
              await sendPaidProductReceiptEmail({
                to: visBuyerEmail,
                productName: addOnName,
                productSubtitle: `Active for ${durationDays} days`,
                ctaLabel: "Manage Listing",
                ctaUrl: `${baseUrl}/listings/${listingId}`,
                bodyText: `Your ${addOnName} is active and will run for ${durationDays} days. Promotion automation is queued — no further action needed.`,
                secondaryLink: {
                  title: "Help buyers say yes",
                  description: "Add a CLEANBI grade to your listing — verified 17-factor location score that pre-qualifies the deal for SBA buyers.",
                  label: "Score this location",
                  url: `${baseUrl}/cleanbi-map`,
                },
                amountCents: amountTotal,
                source: "visibility_addon",
              });
            } catch (mailErr: any) {
              console.error(`[visibility-addon] Email send failed:`, mailErr?.message || mailErr);
            }
          }

          // Trigger async job processing for non-carousel features
          if (jobsToCreate.length > 0) {
            // Process jobs asynchronously (don't await - let webhook complete quickly)
            import("./visibility-automation").then(({ processOrderJobs }) => {
              processOrderJobs(updatedOrder.id).catch((err: Error) => {
                console.error(`❌ Async job processing failed: ${err.message}`);
              });
            });
          }
        } catch (error: any) {
          console.error(`❌ Failed to fulfill visibility add-on: ${error.message}`);
        }
      }
      
      // Report purchase (CLEANBI pay-per-play $49 one-time)
      if (metadata.type === "report_purchase" && metadata.reportType) {
        try {
          const { handleReportPurchaseWebhook } = await import("./report-purchase-routes");
          await handleReportPurchaseWebhook(event);
          
          await logActivity('purchase', `Report purchased: ${metadata.reportType}`, session.customer_email || metadata.email || undefined, {
            type: 'report',
            reportType: metadata.reportType,
            address: metadata.address || '',
            amount: amountTotal / 100,
          });
          
          await notifyPurchase({
            type: 'report',
            productName: `CLEANBI ${metadata.reportType.charAt(0).toUpperCase() + metadata.reportType.slice(1)} Report`,
            amount: amountTotal,
            customerEmail: session.customer_email || metadata.email,
          });
          
          console.log(`✅ Report purchase processed: ${metadata.reportType} for ${metadata.email} (address: ${metadata.address || 'N/A'})`);
        } catch (error: any) {
          console.error(`❌ Failed to process report purchase: ${error.message}`);
          // Bubble FATAL_WEBHOOK errors (lite→full upgrade slug drift etc.) so
          // the express handler returns 5xx and Stripe retries. Without this,
          // a paid $200 upgrade can silently fail to flip the tier.
          if (error?.fatalWebhook || /FATAL_WEBHOOK/.test(String(error?.message || ""))) {
            throw error;
          }
        }
      }

      // Credit-pack purchase ($49 / $99 / $199 CLEANBI ad funnel).
      // CRITICAL: must be wired into the main webhook so credits grant even if
      // the buyer never lands on /credits/success (closed tab, lost wifi, etc).
      // The helper is idempotent — it CAS-checks `status !== 'completed'` and
      // claims anonymous purchases via `claimAnonymousCreditPurchase` (the same
      // path /verify uses), so calling it here AND from /verify is safe.
      if (metadata.type === "credit_purchase") {
        try {
          const { handleReportPurchaseWebhook } = await import("./report-purchase-routes");
          await handleReportPurchaseWebhook(event);

          const credits = parseInt(metadata.credits || "0", 10);
          await logActivity('purchase', `Credits purchased: ${metadata.packType} (${credits} credits)`, session.customer_email || metadata.email || undefined, {
            type: 'credit_pack',
            packType: metadata.packType || '',
            credits,
            amount: amountTotal / 100,
            funnel: metadata.funnel || '',
            utmSource: metadata.utm_source || '',
            utmCampaign: metadata.utm_campaign || '',
          });

          await notifyPurchase({
            type: 'credit_pack',
            productName: `${metadata.packType || 'Credit'} Pack — ${credits} credits`,
            amount: amountTotal,
            customerEmail: session.customer_email || metadata.email,
          });

          console.log(`✅ Credit purchase fulfilled via webhook: ${metadata.packType} (${credits} credits) for ${metadata.email} [funnel=${metadata.funnel || 'organic'}, utm=${metadata.utm_source || '-'}]`);
        } catch (error: any) {
          console.error(`❌ Failed to process credit purchase: ${error.message}`);
        }
      }

      // Buyer Bundle ($249 = Memo + SBA, save $59) — webhook safety net.
      // Fulfills BOTH deliverables in one shot. Idempotent on both sides.
      if (metadata.product === "buyer_bundle") {
        try {
          const { fulfillBuyerBundleFromSession } = await import("./routes/buyer-bundle");
          const result = await fulfillBuyerBundleFromSession(session);
          if (result.firstFulfillment) {
            await logActivity('purchase', `Buyer Bundle purchased`, result.email || undefined, {
              type: 'buyer_bundle',
              address: String(result.address || '').slice(0, 100),
              amount: amountTotal / 100,
            });
            await notifyPurchase({
              type: 'buyer_bundle',
              productName: `Buyer Bundle — ${String(result.address || '').slice(0, 60)}`,
              amount: amountTotal,
              customerEmail: result.email,
            });
            console.log(`✅ Buyer Bundle fulfilled via webhook: ${session.id}`);
          } else {
            console.log(`ℹ️ Buyer Bundle already fulfilled (verify won the race): ${session.id}`);
          }
        } catch (error: any) {
          console.error(`❌ Failed to fulfill Buyer Bundle via webhook: ${error.message}`);
        }
      }

      // SBA Lender Pack ($179) — webhook safety net for verify-on-redirect flow.
      // If the buyer never lands on /success (closed tab, network drop, ad blocker)
      // the verify endpoint never runs and the row stays pending forever even though
      // Stripe collected the money. This handler makes the webhook the source of truth.
      if (metadata.product === "sba_lender_pack") {
        try {
          const { fulfillSbaLenderPackFromSession } = await import("./fulfillment/sba-lender-pack");
          const result = await fulfillSbaLenderPackFromSession(session);
          if (result.firstFulfillment) {
            await logActivity('purchase', `SBA Lender Pack purchased`, session.customer_details?.email || session.customer_email || undefined, {
              type: 'sba_lender_pack',
              address: String(metadata.address || '').slice(0, 100),
              amount: amountTotal / 100,
            });
            await notifyPurchase({
              type: 'sba_lender_pack',
              productName: `SBA Lender Pack — ${String(metadata.address || '').slice(0, 60)}`,
              amount: amountTotal,
              customerEmail: session.customer_details?.email || session.customer_email,
            });
            console.log(`✅ SBA Lender Pack fulfilled via webhook: ${session.id}`);
          } else {
            console.log(`ℹ️ SBA Lender Pack already fulfilled (verify won the race): ${session.id}`);
          }
        } catch (error: any) {
          console.error(`❌ Failed to fulfill SBA Lender Pack via webhook: ${error.message}`);
        }
      }

      // Document orders: Landlord Prospectus ($299, instant AI), Landlord
      // Prospectus — Founder-Reviewed ($499, AI draft → Nick signs), and
      // Project Binder ($1,499, fully hand-built). Webhook safety net marks the
      // row paid; instant/founder tiers also fire the AI generator (idempotent
      // via the generator's paid→drafting CAS). Project Binder stays queue-only.
      if (
        metadata.product === "landlord_prospectus" ||
        metadata.product === "landlord_prospectus_founder" ||
        metadata.product === "project_binder"
      ) {
        try {
          const { fulfillDocumentOrderFromSession, getProductConfig } = await import("./fulfillment/document-orders");
          const result = await fulfillDocumentOrderFromSession(session);
          const productLabel = getProductConfig(result.productType)?.productName || result.productType;
          if (result.firstFulfillment) {
            await logActivity(
              "purchase",
              `${productLabel} purchased`,
              session.customer_details?.email || session.customer_email || undefined,
              {
                type: result.productType,
                address: String(metadata.address || "").slice(0, 100),
                amount: amountTotal / 100,
              },
            );
            await notifyPurchase({
              type: result.productType,
              productName: `${productLabel} — ${String(metadata.address || "").slice(0, 60)}`,
              amount: amountTotal,
              customerEmail: session.customer_details?.email || session.customer_email,
            });
            console.log(`✅ ${result.productType} fulfilled via webhook: ${session.id}`);
          } else {
            console.log(`ℹ️ ${result.productType} already fulfilled: ${session.id}`);
          }
        } catch (error: any) {
          console.error(`❌ Failed to fulfill document order via webhook: ${error.message}`);
        }
      }

      // CLEANBI Add-ons ($29-$99) — same webhook safety net.
      if (metadata.product === "cleanbi_addon") {
        try {
          const { fulfillCleanbiAddonFromSession } = await import("./fulfillment/cleanbi-addon");
          const result = await fulfillCleanbiAddonFromSession(session);
          if (result.firstFulfillment) {
            await logActivity('purchase', `CLEANBI Add-on purchased: ${metadata.addon_type}`, session.customer_details?.email || session.customer_email || undefined, {
              type: 'cleanbi_addon',
              addonType: metadata.addon_type || '',
              address: String(metadata.address || '').slice(0, 100),
              amount: amountTotal / 100,
            });
            await notifyPurchase({
              type: 'cleanbi_addon',
              productName: `CLEANBI Add-on (${metadata.addon_type}) — ${String(metadata.address || '').slice(0, 60)}`,
              amount: amountTotal,
              customerEmail: session.customer_details?.email || session.customer_email,
            });
            console.log(`✅ CLEANBI Add-on fulfilled via webhook: ${metadata.addon_type} ${session.id}`);
          } else {
            console.log(`ℹ️ CLEANBI Add-on already fulfilled (verify won the race): ${session.id}`);
          }
        } catch (error: any) {
          console.error(`❌ Failed to fulfill CLEANBI Add-on via webhook: ${error.message}`);
        }
      }
    }

    // Handle subscription creation - CLEANBI tier sync + Welcome Email
    if (event.type === "customer.subscription.created") {
      const subscription = event.data.object as Stripe.Subscription;
      console.log(`✅ Subscription created: ${subscription.id} for customer ${subscription.customer}`);

      // BULLETPROOF DUP CLEANUP — runs BEFORE any DB writes / emails so a
      // duplicate sub never spawns welcome mail, drip enrollment, or a tier
      // flip. Catches the anon→authed two-tab race that bit Anant Patel on
      // 2026-05-16 (cus_UWrwPhEWkiPPwa orphan vs. cus_UWs0QKi18LWf7l kept).
      try {
        const { cleanupDuplicateMembershipSubscription } = await import(
          "./lib/duplicate-subscription-cleanup"
        );
        const dup = await cleanupDuplicateMembershipSubscription(
          stripe,
          subscription,
        );
        if (dup.canceledDuplicate) {
          console.log(
            `🧹 Duplicate sub ${dup.canceledSubId} canceled; survivor=${dup.keptSubId}. Skipping fulfillment for this event.`,
          );

          // Re-sync the SURVIVING subscription's state to the user row so the
          // kept sub's trial_end / status / tier are written immediately,
          // not waiting on the next webhook or 24h drift cron. Without this,
          // the user row keeps whatever was written by the duplicate's
          // earlier subscription.created event (often with the wrong
          // trial_end). The reconcile is idempotent and entitled-only.
          //
          // CRITICAL: reconcile by the SURVIVOR's customer id (dup.keptCustomerId),
          // NOT subscription.customer (which is the duplicate's customer). Anon
          // checkouts spawn fresh Stripe customers, so the survivor often lives
          // on a different customer id. Passing the duplicate's customer would
          // make reconcile find no entitled subs and flip the user to free.
          try {
            if (dup.keptCustomerId && dup.keptSubId) {
              const { reconcileUserSubscriptionFromStripe } = await import(
                "./lib/update-subscription-state"
              );
              let r = await reconcileUserSubscriptionFromStripe(
                dup.keptCustomerId,
                stripe,
                { preferSubscriptionId: dup.keptSubId },
              );
              console.log(
                `🔄 Post-dup-cleanup reconcile: survivor customer ${dup.keptCustomerId} → ${r?.tier?.toUpperCase()} (${r?.status}, rows: ${r?.rowsAffected}${r?.skipped ? `, skipped=${r.skipped}` : ""})`,
              );

              // Rows=0 fallback: the user row is still keyed to the duplicate
              // customer id (or no customer id at all). Re-link by email so
              // future webhooks land on the survivor, then retry reconcile.
              if (r && r.rowsAffected === 0) {
                console.warn(
                  `⚠️ Post-dup-cleanup reconcile rowsAffected=0 — attempting email re-link to survivor customer ${dup.keptCustomerId} (sub ${dup.keptSubId})`,
                );
                try {
                  const survivorCust = await stripe.customers.retrieve(
                    dup.keptCustomerId,
                  );
                  const survivorEmail =
                    !("deleted" in survivorCust) && survivorCust.email
                      ? survivorCust.email.toLowerCase()
                      : null;
                  if (survivorEmail) {
                    const { db } = await import("./db");
                    const { users } = await import("@shared/schema");
                    const { sql } = await import("drizzle-orm");
                    // Force the user row matching this email onto the survivor
                    // customer, overwriting any prior orphan-duplicate link.
                    // Safe: dup-cleanup already canceled the duplicate sub and
                    // detached its payment method, so the old customer id no
                    // longer represents an entitled subscription.
                    const updated = await db
                      .update(users)
                      .set({ stripeCustomerId: dup.keptCustomerId })
                      .where(sql`LOWER(${users.email}) = LOWER(${survivorEmail})`)
                      .returning({ id: users.id });
                    if (updated.length > 0) {
                      console.log(
                        `🔗 Re-linked user ${updated[0].id} (${survivorEmail}) → survivor customer ${dup.keptCustomerId}`,
                      );
                      r = await reconcileUserSubscriptionFromStripe(
                        dup.keptCustomerId,
                        stripe,
                        { preferSubscriptionId: dup.keptSubId },
                      );
                      console.log(
                        `🔄 Post-relink reconcile retry → ${r?.tier?.toUpperCase()} (${r?.status}, rows: ${r?.rowsAffected})`,
                      );
                    } else {
                      console.warn(
                        `⚠️ No user row found for survivor email ${survivorEmail} — drift cron will retry`,
                      );
                    }
                  } else {
                    console.warn(
                      `⚠️ Survivor customer ${dup.keptCustomerId} has no email — drift cron will retry`,
                    );
                  }
                } catch (relinkErr: any) {
                  console.error(
                    `⚠️ Email re-link fallback failed: ${relinkErr?.message}`,
                  );
                }
              }
            } else {
              console.warn(
                `⚠️ Post-dup-cleanup reconcile skipped: missing keptCustomerId/keptSubId`,
              );
            }
          } catch (reconcileErr: any) {
            console.error(
              `⚠️ Post-dup-cleanup reconcile failed (drift cron will catch within 24h): ${reconcileErr?.message}`,
            );
          }

          return res.status(200).json({
            received: true,
            duplicate_canceled: dup.canceledSubId,
            survivor: dup.keptSubId,
          });
        }
      } catch (dupErr: any) {
        console.error(
          `⚠️ dup-cleanup wrapper failed (continuing fulfillment): ${dupErr?.message}`,
        );
      }

      // Opportunistic backfill BEFORE any DB lookup that joins on
      // stripe_customer_id — otherwise paying users with NULL customer_id stay
      // marked free.
      try {
        const { linkStripeCustomerToUserByEmail } = await import("./lib/link-stripe-customer");
        const custId = typeof subscription.customer === 'string'
          ? subscription.customer : (subscription.customer as any)?.id;
        let custEmail = subscription.metadata?.customerEmail || null;
        if (!custEmail && custId) {
          try {
            const c = await stripe.customers.retrieve(custId);
            if (!('deleted' in c)) custEmail = c.email || null;
          } catch {}
        }
        await linkStripeCustomerToUserByEmail(custId, custEmail);
      } catch (linkErr: any) {
        console.error(`⚠️ subscription.created link backfill skipped: ${linkErr?.message}`);
      }

      // Sync CLEANBI subscription to database
      await syncCLEANBISubscription(subscription);
      
      // Sync membership tier (subscriptionTier + isPro) via the
      // single helper so the columns can never drift apart. Pass the raw
      // metadata tier through — normalizeTierId() handles legacy aliases
      // (starter, cleanbi_pro, cleanbi_enterprise, white_label) and defaults
      // unknown values to "free", so no pre-filter is needed.
      const membershipTier = subscription.metadata?.tierId || subscription.metadata?.tier;
      if (membershipTier) {
        try {
          const { updateUserSubscriptionState } = await import("./lib/update-subscription-state");
          const custId = typeof subscription.customer === 'string'
            ? subscription.customer
            : subscription.customer.id;
          const seats = subscription.items.data[0]?.quantity || 1;
          const result = await updateUserSubscriptionState({
            stripeCustomerId: custId,
            tier: membershipTier,
            status: subscription.status,
            stripeSubscriptionId: subscription.id,
            setStripeCustomerId: custId,
            trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null,
          });
          console.log(`✅ Membership tier synced: customer ${custId} → ${result.tier.toUpperCase()} (${seats} seats, status: ${subscription.status}, rows: ${result.rowsAffected})`);
        } catch (tierError: any) {
          console.error(`❌ Failed to sync membership tier: ${tierError.message}`);
        }
      }
      
      // Get subscription amount and product name
      const amount = subscription.items.data[0]?.price?.unit_amount || 0;
      const productName = subscription.metadata?.productName || 
                         subscription.items.data[0]?.price?.nickname || 
                         'Subscription';
      const interval = subscription.items.data[0]?.price?.recurring?.interval || 'month';
      const tier = subscription.metadata?.tierId || 'starter';
      
      // Get customer email - try metadata first, then fetch from Stripe
      let customerEmail = subscription.metadata?.customerEmail;
      let firstName = subscription.metadata?.firstName;
      
      const customerId = typeof subscription.customer === 'string' 
        ? subscription.customer 
        : subscription.customer.id;
      
      // Fallback: Fetch customer data from Stripe if metadata is missing
      if (!customerEmail && customerId) {
        try {
          const customer = await stripe.customers.retrieve(customerId);
          if (!('deleted' in customer)) {
            customerEmail = customer.email || undefined;
            firstName = firstName || customer.name?.split(' ')[0];
            console.log(`📧 Retrieved customer email from Stripe: ${customerEmail}`);
          }
        } catch (e: any) {
          console.error(`⚠️ Could not fetch customer: ${e.message}`);
        }
      }
      
      // Log activity
      await logActivity('subscription_created', `New subscription: ${productName}`, customerEmail || undefined, {
        subscriptionId: subscription.id,
        productName,
        amount: amount / 100,
        interval,
        status: subscription.status,
      });
      
      // Send admin notification
      await notifyPurchase({
        type: 'subscription',
        productName,
        amount,
        interval,
        customerEmail,
      });
      
      // Send welcome email to customer
      if (customerEmail) {
        try {
          await sendWelcomeEmail({
            email: customerEmail,
            firstName,
            tier,
            amount,
            interval,
          });
          console.log(`✅ Welcome email sent to ${customerEmail}`);
        } catch (emailError: any) {
          console.error(`⚠️ Failed to send welcome email: ${emailError.message}`);
        }

        // Enroll paid membership tiers in either:
        //   - pro_trial drip (3-email extraction sequence) when subscription is in trial
        //   - pro_onboarding drip (5-email onboarding) when subscription is active
        // The customer.subscription.updated handler below promotes pro_trial → pro_onboarding
        // when status flips trialing → active (existing source-switch logic in
        // enrollInProOnboarding handles the re-enrollment).
        if (membershipTier && ['pro', 'business', 'enterprise'].includes(membershipTier)) {
          try {
            if (subscription.status === 'trialing') {
              const { enrollInProTrial } = await import("./welcome-drip");
              await enrollInProTrial(customerEmail, firstName);
            } else {
              const { enrollInProOnboarding } = await import("./welcome-drip");
              await enrollInProOnboarding(customerEmail, firstName, membershipTier);
            }
          } catch (dripError: any) {
            console.error(`⚠️ Failed to enroll in drip: ${dripError.message}`);
          }
        }
      } else {
        console.warn(`⚠️ No customer email available for welcome email - subscription ${subscription.id}`);
      }
    }

    // Handle subscription updates - CLEANBI tier sync + Membership tier sync + Upgrade Confirmation
    if (event.type === "customer.subscription.updated") {
      const subscription = event.data.object as Stripe.Subscription;
      const previousAttributes = (event.data as any).previous_attributes;
      console.log(`✅ Subscription updated: ${subscription.id}, status: ${subscription.status}`);

      // Opportunistic backfill — same reason as subscription.created.
      try {
        const { linkStripeCustomerToUserByEmail } = await import("./lib/link-stripe-customer");
        const custId = typeof subscription.customer === 'string'
          ? subscription.customer : (subscription.customer as any)?.id;
        let custEmail = subscription.metadata?.customerEmail || null;
        if (!custEmail && custId) {
          try {
            const c = await stripe.customers.retrieve(custId);
            if (!('deleted' in c)) custEmail = c.email || null;
          } catch {}
        }
        await linkStripeCustomerToUserByEmail(custId, custEmail);
      } catch (linkErr: any) {
        console.error(`⚠️ subscription.updated link backfill skipped: ${linkErr?.message}`);
      }

      // SiteScore API subscription — suspend on adverse status, reactivate on recovery.
      // The CLEANBI handlers below rely on `tierId` in metadata; SiteScore uses `product`.
      if (subscription.metadata?.product === "sitescore_api") {
        const sitescoreCustomerId = typeof subscription.customer === 'string'
          ? subscription.customer : (subscription.customer as any)?.id;
        const sitescoreEmail = subscription.metadata?.email || null;
        const adverseStatuses = ["past_due", "unpaid", "canceled", "paused"];
        if (adverseStatuses.includes(subscription.status)) {
          try {
            const { suspendSitescoreApiAccess } = await import("./sitescore-checkout");
            const suspendResult = await suspendSitescoreApiAccess({ email: sitescoreEmail, stripeCustomerId: sitescoreCustomerId });
            console.log(`⚠️ SiteScore API suspended (status=${subscription.status}) for ${sitescoreEmail || sitescoreCustomerId} — ${suspendResult.keysRevoked} key(s) revoked`);
          } catch (suspendErr: any) {
            console.error(`❌ Failed to suspend SiteScore API on subscription.updated: ${suspendErr?.message}`);
          }
        } else if (subscription.status === "active" || subscription.status === "trialing") {
          // Payment recovered — restore tenant + API key access
          try {
            const { reactivateSitescoreApiAccess } = await import("./sitescore-checkout");
            const reactivateResult = await reactivateSitescoreApiAccess({ email: sitescoreEmail, stripeCustomerId: sitescoreCustomerId });
            console.log(`✅ SiteScore API reactivated (status=${subscription.status}) for ${sitescoreEmail || sitescoreCustomerId} — ${reactivateResult.keysRestored} key(s) restored`);
          } catch (reactivateErr: any) {
            console.error(`❌ Failed to reactivate SiteScore API on subscription.updated: ${reactivateErr?.message}`);
          }
        }
        return res.json({ received: true });
      }
      
      // Get customer ID for database lookup
      const customerId = typeof subscription.customer === 'string' 
        ? subscription.customer 
        : subscription.customer.id;
      
      // Fetch old tier from database BEFORE syncing (reliable source of truth)
      let oldTierFromDb: string | null = null;
      try {
        const { db } = await import("./db");
        const { users } = await import("@shared/schema");
        const { eq } = await import("drizzle-orm");
        
        const [existingUser] = await db.select({ subTier: users.subscriptionTier })
          .from(users)
          .where(eq(users.stripeCustomerId, customerId))
          .limit(1);
        
        oldTierFromDb = existingUser?.subTier || null;
      } catch (e: any) {
        console.error(`⚠️ Could not fetch old tier from DB: ${e.message}`);
      }
      
      // Sync CLEANBI subscription changes to database
      await syncCLEANBISubscription(subscription);
      
      // Sync membership tier on updates (tier change, reactivation, etc.).
      // Pass raw metadata tier — normalizeTierId() inside the helper handles
      // legacy aliases. No pre-filter (avoids drift when metadata uses an alias).
      const updatedMembershipTier = subscription.metadata?.tierId || subscription.metadata?.tier;
      if (updatedMembershipTier) {
        try {
          const { db } = await import("./db");
          const { users } = await import("@shared/schema");
          const { eq } = await import("drizzle-orm");
          
          const isActive = ['active', 'trialing'].includes(subscription.status);
          const { updateUserSubscriptionState } = await import("./lib/update-subscription-state");
          const result = await updateUserSubscriptionState({
            stripeCustomerId: customerId,
            tier: updatedMembershipTier,
            status: subscription.status,
            stripeSubscriptionId: subscription.id,
            trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null,
          });
          console.log(`✅ Membership tier updated: customer ${customerId} → ${isActive ? result.tier.toUpperCase() : 'FREE'} (status: ${subscription.status}, rows: ${result.rowsAffected})`);

          // Trial → active promotion: if subscription was trialing and is now active,
          // switch the user from pro_trial drip to pro_onboarding drip. enrollInProOnboarding
          // is idempotent and handles the source-switch + dripStep reset.
          const prevStatus = previousAttributes?.status;
          if (prevStatus === 'trialing' && subscription.status === 'active') {
            try {
              const [u] = await db.select({ email: users.email, firstName: users.firstName })
                .from(users)
                .where(eq(users.stripeCustomerId, customerId))
                .limit(1);
              if (u?.email) {
                const { enrollInProOnboarding } = await import("./welcome-drip");
                await enrollInProOnboarding(u.email, u.firstName, updatedMembershipTier);
                console.log(`🎯 Trial→active: ${u.email} promoted from pro_trial to pro_onboarding drip`);
              }
            } catch (promoErr: any) {
              console.error(`⚠️ Failed to promote trial→onboarding drip: ${promoErr.message}`);
            }
          }
        } catch (tierError: any) {
          console.error(`❌ Failed to sync membership tier on update: ${tierError.message}`);
        }
      }
      
      // Get new tier from metadata or derive from price
      const newTier = subscription.metadata?.tierId || 'starter';
      const oldTier = oldTierFromDb || 'free';
      
      // Only proceed if tier actually changed and items/price changed
      const hasItemChange = previousAttributes?.items || previousAttributes?.default_payment_method;
      
      if (hasItemChange && newTier !== oldTier) {
        const amount = subscription.items.data[0]?.price?.unit_amount || 0;
        const interval = subscription.items.data[0]?.price?.recurring?.interval || 'month';
        
        // Get customer email - try metadata first, then fetch from Stripe
        let customerEmail = subscription.metadata?.customerEmail;
        let firstName = subscription.metadata?.firstName;
        
        if (!customerEmail) {
          try {
            const customer = await stripe.customers.retrieve(customerId);
            if (!('deleted' in customer)) {
              customerEmail = customer.email || undefined;
              firstName = customer.name?.split(' ')[0];
            }
          } catch (e: any) {
            console.error(`⚠️ Could not fetch customer: ${e.message}`);
          }
        }
        
        // Only send email if tier actually changed and it's an upgrade
        const tierRanks: Record<string, number> = { free: 0, starter: 1, pro: 2, enterprise: 3 };
        const isUpgrade = (tierRanks[newTier] || 0) > (tierRanks[oldTier] || 0);
        
        if (isUpgrade && customerEmail) {
          try {
            await sendUpgradeConfirmationEmail({
              email: customerEmail,
              firstName,
              oldTier,
              newTier,
              amount,
              interval,
            });
            console.log(`✅ Upgrade confirmation email sent to ${customerEmail}: ${oldTier} → ${newTier}`);
            
            // Log activity
            await logActivity('subscription_upgraded', `Upgrade: ${oldTier} → ${newTier}`, customerEmail, {
              subscriptionId: subscription.id,
              oldTier,
              newTier,
              amount: amount / 100,
            });
          } catch (emailError: any) {
            console.error(`⚠️ Failed to send upgrade email: ${emailError.message}`);
          }
        }
      }
    }

    // Handle subscription deletion/cancellation - Revert to FREE tier + Send Cancellation Email
    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      console.log(`⚠️  Subscription canceled: ${subscription.id}`);
      
      // Get customer ID
      const customerId = typeof subscription.customer === 'string' 
        ? subscription.customer 
        : subscription.customer.id;

      // SiteScore API subscription — suspend tenant + revoke all active API keys.
      if (subscription.metadata?.product === "sitescore_api") {
        const sitescoreEmail = subscription.metadata?.email || null;
        try {
          const { suspendSitescoreApiAccess } = await import("./sitescore-checkout");
          const suspendResult = await suspendSitescoreApiAccess({ email: sitescoreEmail, stripeCustomerId: customerId });
          console.log(`✅ SiteScore API subscription deleted — tenant ${suspendResult.tenantId} suspended, ${suspendResult.keysRevoked} key(s) revoked`);
        } catch (suspendErr: any) {
          console.error(`❌ Failed to suspend SiteScore API on subscription.deleted: ${suspendErr?.message}`);
        }
        return res.json({ received: true });
      }
      
      // Get customer email - try metadata first, then fetch from Stripe
      let customerEmail = subscription.metadata?.customerEmail;
      let firstName = subscription.metadata?.firstName;
      const tier = subscription.metadata?.tierId || 'starter';
      
      // Fallback: Fetch customer data from Stripe if metadata is missing
      if (!customerEmail && customerId) {
        try {
          const customer = await stripe.customers.retrieve(customerId);
          if (!('deleted' in customer)) {
            customerEmail = customer.email || undefined;
            firstName = firstName || customer.name?.split(' ')[0];
            console.log(`📧 Retrieved customer email from Stripe for cancellation: ${customerEmail}`);
          }
        } catch (e: any) {
          console.error(`⚠️ Could not fetch customer: ${e.message}`);
        }
      }
      
      // Log activity
      await logActivity('subscription_canceled', `Subscription canceled: ${subscription.id}`, customerEmail || undefined, {
        subscriptionId: subscription.id,
        customerId,
        tier,
      });
      
      // Revert CLEANBI tier AND membership tier to FREE via the unified helper.
      // Pass the canceled subscription.id (not null) so the ghost-cancel guard
      // can detect when this 'deleted' event belongs to an orphaned duplicate
      // whose customer was already replaced by the survivor on the user row.
      const { updateUserSubscriptionState } = await import("./lib/update-subscription-state");
      const revertResult = await updateUserSubscriptionState({
        stripeCustomerId: customerId,
        tier: 'free',
        status: 'canceled',
        stripeSubscriptionId: subscription.id,
      });
      console.log(`✅ CLEANBI + membership tier reverted to FREE for customer ${customerId} (rows: ${revertResult.rowsAffected})`);
      
      // Send cancellation email to customer
      if (customerEmail) {
        try {
          // Calculate when access ends (current_period_end)
          const endDate = new Date((subscription as any).current_period_end * 1000);
          
          await sendCancellationEmail({
            email: customerEmail,
            firstName,
            tier,
            endDate,
          });
          console.log(`✅ Cancellation email sent to ${customerEmail}`);

          // Save-offer follow-up: 30 days of credits + exit survey. Sent
          // immediately alongside the receipt — single shot, fire-and-forget,
          // never blocks the webhook ack on email infra. Idempotent via
          // sent_lifecycle_emails so Stripe 5xx retries don't double-send.
          try {
            const [{ sendCancelSaveOfferEmail }, lifecycleSent] = await Promise.all([
              import("./email/cancel-save-offer"),
              import("./lib/sent-lifecycle-emails"),
            ]);
            const dedupeKey = `cancel_save:${subscription.id}`;
            if (await lifecycleSent.alreadySent("cancel_save_offer", dedupeKey)) {
              console.log(`↩️  Cancel save-offer already sent for ${subscription.id}, skipping`);
            } else {
              const ok = await sendCancelSaveOfferEmail({ to: customerEmail, firstName, tier });
              if (ok) {
                await lifecycleSent.markSent("cancel_save_offer", dedupeKey);
                console.log(`✅ Cancel save-offer sent to ${customerEmail}`);
              }
            }
          } catch (saveErr: any) {
            console.error(`⚠️ Failed to send cancel save-offer: ${saveErr.message}`);
          }
        } catch (emailError: any) {
          console.error(`⚠️ Failed to send cancellation email: ${emailError.message}`);
        }
      } else {
        console.warn(`⚠️ No customer email available for cancellation email - subscription ${subscription.id}`);
      }
    }

    // Handle trial ending notification (sent 3 days before trial ends)
    if (event.type === "customer.subscription.trial_will_end") {
      const subscription = event.data.object as Stripe.Subscription;
      console.log(`⏰ Trial ending soon: ${subscription.id} for customer ${subscription.customer}`);
      
      try {
        // Sync subscription state
        await syncCLEANBISubscription(subscription);
        
        // Get customer ID
        const customerId = typeof subscription.customer === 'string' 
          ? subscription.customer 
          : subscription.customer.id;
        
        // Get subscription details
        const tier = subscription.metadata?.tierId || 'starter';
        const amount = subscription.items.data[0]?.price?.unit_amount || 0;
        const interval = subscription.items.data[0]?.price?.recurring?.interval || 'month';
        const trialEndDate = new Date((subscription.trial_end || 0) * 1000);
        
        // Get customer email - try metadata first, then fetch from Stripe
        let customerEmail = subscription.metadata?.customerEmail;
        let firstName = subscription.metadata?.firstName;
        
        if (!customerEmail && customerId) {
          try {
            const customer = await stripe.customers.retrieve(customerId);
            if (!('deleted' in customer)) {
              customerEmail = customer.email || undefined;
              firstName = firstName || customer.name?.split(' ')[0];
              console.log(`📧 Retrieved customer email from Stripe for trial ending: ${customerEmail}`);
            }
          } catch (e: any) {
            console.error(`⚠️ Could not fetch customer for trial ending: ${e.message}`);
          }
        }
        
        // Log activity
        await logActivity('trial_ending', `Trial ending in 3 days: ${tier}`, customerEmail || undefined, {
          subscriptionId: subscription.id,
          customerId,
          tier,
          trialEndDate: trialEndDate.toISOString(),
          amount: amount / 100,
        });
        
        // Send trial ending notification email
        if (customerEmail) {
          try {
            await sendTrialEndingEmail({
              email: customerEmail,
              firstName,
              tier,
              trialEndDate,
              amount,
              interval,
            });
            console.log(`✅ Trial ending email sent to ${customerEmail}`);
            
            // Also send admin notification
            await notifySubscriptionEvent({
              type: 'trial_ending',
              customerEmail,
              tier,
              trialEndDate,
            });
          } catch (emailError: any) {
            console.error(`⚠️ Failed to send trial ending email: ${emailError.message}`);
          }
        } else {
          console.warn(`⚠️ No customer email available for trial ending notification - subscription ${subscription.id}`);
        }
      } catch (error: any) {
        console.error(`❌ Error handling trial_will_end event: ${error.message}`);
      }
    }

    // Handle successful subscription payments - Confirm renewal, log activity
    if (event.type === "invoice.payment_succeeded") {
      const invoice: any = event.data.object;
      const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id;
      console.log(`✅ Invoice paid: ${invoice.id} for subscription ${subscriptionId || 'none'}`);
      
      // Handle CLEANBI subscriptions
      if (subscriptionId) {
        try {
          // Retrieve subscription to sync
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);

          // SiteScore API subscription — reactivate on successful renewal payment.
          if (subscription.metadata?.product === "sitescore_api") {
            const sitescoreCustomerId = typeof subscription.customer === 'string'
              ? subscription.customer : (subscription.customer as any)?.id;
            const sitescoreEmail = subscription.metadata?.email || invoice.customer_email || null;
            try {
              const { reactivateSitescoreApiAccess } = await import("./sitescore-checkout");
              const result = await reactivateSitescoreApiAccess({ email: sitescoreEmail, stripeCustomerId: sitescoreCustomerId });
              console.log(`✅ SiteScore API reactivated (invoice paid) for ${sitescoreEmail || sitescoreCustomerId} — ${result.keysRestored} key(s) restored`);
            } catch (reactErr: any) {
              console.error(`❌ Failed to reactivate SiteScore API on invoice.payment_succeeded: ${reactErr?.message}`);
            }
            return res.json({ received: true });
          }
          const tier = subscription.metadata?.tierId || 'starter';
          const customerId = typeof subscription.customer === 'string' 
            ? subscription.customer 
            : subscription.customer.id;
          
          // Sync subscription state (sets status to 'active')
          await syncCLEANBISubscription(subscription);
          
          // Get customer email for logging
          let customerEmail = subscription.metadata?.customerEmail;
          if (!customerEmail && customerId) {
            try {
              const customer = await stripe.customers.retrieve(customerId);
              if (!('deleted' in customer)) {
                customerEmail = customer.email || undefined;
              }
            } catch (e: any) {
              console.error(`⚠️ Could not fetch customer email: ${e.message}`);
            }
          }
          
          // Check if this is a renewal (not initial payment)
          const isRenewal = invoice.billing_reason === 'subscription_cycle';
          const amountPaid = (invoice.amount_paid / 100).toFixed(2);
          
          // Log activity for subscription renewal
          await logActivity(
            isRenewal ? 'subscription_renewed' : 'subscription_payment', 
            `${isRenewal ? 'Subscription renewed' : 'Payment succeeded'}: ${tier} - $${amountPaid}`, 
            customerEmail || undefined, 
            {
              subscriptionId,
              customerId,
              tier,
              amount: parseFloat(amountPaid),
              invoiceId: invoice.id,
              billingReason: invoice.billing_reason,
            }
          );
          
          console.log(`✅ ${isRenewal ? 'Subscription renewed' : 'Payment confirmed'} for ${tier} tier - $${amountPaid}`);
        } catch (error: any) {
          console.error(`❌ Error handling invoice.payment_succeeded: ${error.message}`);
        }
      }
      
      // Handle advertising invoices (custom invoices like Benjamin/Londr)
      if (invoice.metadata?.type === "advertising") {
        const customerEmail = invoice.customer_email || 'unknown';
        const companyName = invoice.metadata?.companyName || 'Unknown Company';
        const amountPaid = (invoice.amount_paid / 100).toFixed(2);
        
        console.log(`💰 ADVERTISING INVOICE PAID: $${amountPaid} from ${companyName} (${customerEmail})`);
        
        // Log activity
        await logActivity('advertising_payment', `Advertising payment: $${amountPaid} from ${companyName}`, customerEmail || undefined, {
          companyName,
          amount: parseFloat(amountPaid),
          invoiceId: invoice.id,
        });
        
        // Send SMS notification to owner
        try {
          const { Resend } = await import("resend");
          const resend = new Resend(process.env.RESEND_API_KEY);
          
          // Email notification
          await resend.emails.send({
            from: "WashBizHub <notifications@washbizhub.com>",
            to: ["info@washbizhub.com"],
            subject: `💰 Advertising Payment: $${amountPaid} from ${companyName}`,
            text: `Invoice paid!\n\nCompany: ${companyName}\nAmount: $${amountPaid}\nEmail: ${customerEmail}\nInvoice ID: ${invoice.id}\n\nView in Stripe Dashboard: https://dashboard.stripe.com/invoices/${invoice.id}`
          });
          
          console.log(`✅ Payment notification sent for ${companyName}`);
        } catch (notifyError: any) {
          console.error(`⚠️ Failed to send payment notification: ${notifyError.message}`);
        }
      }
    }

    // Handle failed subscription payments - Mark at risk, sync state, send warning notification
    if (event.type === "invoice.payment_failed") {
      const invoice: any = event.data.object;
      console.error(`❌ Invoice payment failed: ${invoice.id} for customer ${invoice.customer}`);
      
      const subscriptionId = typeof invoice.subscription === 'string' 
        ? invoice.subscription 
        : invoice.subscription?.id;
      
      if (subscriptionId) {
        try {
          // Get subscription details
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const tier = subscription.metadata?.tierId;

          // SiteScore API subscription — suspend tenant + revoke API key on
          // payment failure so former subscribers cannot keep using the API.
          if (subscription.metadata?.product === "sitescore_api") {
            const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id;
            const customerEmail = invoice.customer_email || subscription.metadata?.email || null;
            try {
              const { suspendSitescoreApiAccess } = await import("./sitescore-checkout");
              const suspendResult = await suspendSitescoreApiAccess({ email: customerEmail, stripeCustomerId: customerId });
              console.log(`⚠️ SiteScore API suspended for ${customerEmail || customerId} — ${suspendResult.keysRevoked} key(s) revoked`);
            } catch (suspendErr: any) {
              console.error(`❌ Failed to suspend SiteScore API on payment failure: ${suspendErr?.message}`);
            }
            return res.json({ received: true });
          }
          
          // Only process CLEANBI subscription payment failures
          if (!tier) {
            console.log(`⚠️ Invoice ${invoice.id} is not a CLEANBI subscription - skipping payment failed handling`);
            return res.json({ received: true });
          }
          
          // Sync subscription state (will set status to past_due based on Stripe status)
          await syncCLEANBISubscription(subscription);
          console.log(`⚠️ CLEANBI subscription marked at risk (past_due) for ${subscriptionId}`);
          
          // Get customer email - try invoice first, then Stripe customer
          let customerEmail = invoice.customer_email;
          let firstName = subscription.metadata?.firstName;
          
          const customerId = typeof invoice.customer === 'string' 
            ? invoice.customer 
            : invoice.customer?.id;
          
          if (!customerEmail && customerId) {
            try {
              const customer = await stripe.customers.retrieve(customerId);
              if (!('deleted' in customer)) {
                customerEmail = customer.email || undefined;
                firstName = firstName || customer.name?.split(' ')[0];
              }
            } catch (e: any) {
              console.error(`⚠️ Could not fetch customer for payment failed email: ${e.message}`);
            }
          }
          
          const amount = invoice.amount_due || 0;
          const attemptCount = invoice.attempt_count || 1;
          
          // Log activity for payment failure
          await logActivity('payment_failed', `Payment failed for ${tier} subscription (attempt ${attemptCount})`, customerEmail || undefined, {
            subscriptionId,
            customerId,
            tier,
            amount: amount / 100,
            invoiceId: invoice.id,
            attemptCount,
          });
          
          if (customerEmail) {
            // Send warning email to customer
            await sendPaymentFailedEmail({
              email: customerEmail,
              firstName,
              tier,
              amount,
            });
            console.log(`✅ Payment failed warning email sent to ${customerEmail}`);
            
            // Send admin notification for payment failure
            await notifySubscriptionEvent({
              type: 'payment_failed',
              customerEmail,
              tier,
              amount: amount / 100,
              attemptCount,
            });
          } else {
            console.warn(`⚠️ No customer email available for payment failed email - invoice ${invoice.id}`);
          }
        } catch (error: any) {
          console.error(`❌ Error handling invoice.payment_failed: ${error.message}`);
        }
      }
    }

    // Handle refunds - Auto-downgrade user + Send Refund Confirmation
    // Only processes FULL refunds on CLEANBI subscription charges
    if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      const refundAmount = charge.amount_refunded;
      const originalAmount = charge.amount;
      const isFullRefund = refundAmount >= originalAmount;
      
      console.log(`💸 Charge refunded: ${charge.id}, amount: $${(refundAmount / 100).toFixed(2)} (${isFullRefund ? 'FULL' : 'PARTIAL'})`);
      
      // Only process full refunds to avoid accidentally downgrading users with partial refunds
      if (!isFullRefund) {
        console.log(`⚠️ Partial refund detected - not downgrading user. Full amount: $${(originalAmount / 100).toFixed(2)}, Refunded: $${(refundAmount / 100).toFixed(2)}`);
        // Still log activity for partial refunds
        await logActivity('partial_refund', `Partial refund: $${(refundAmount / 100).toFixed(2)} of $${(originalAmount / 100).toFixed(2)}`, charge.billing_details?.email || undefined, {
          chargeId: charge.id,
          refundAmount: refundAmount / 100,
          originalAmount: originalAmount / 100,
        });
        return res.json({ received: true });
      }
      
      // FIRST: revoke any one-time purchases tied to this charge (Memo, SBA
      // Pack, Buyer Bundle, CLEANBI add-ons, Doctrine Academy enrollment).
      // These have no subscription, so the subscription-only path below would
      // never touch them and access would silently persist after refund.
      try {
        const { revokeOneTimePurchasesForCharge } = await import(
          "./lib/revoke-one-time-purchase"
        );
        const revokeResult = await revokeOneTimePurchasesForCharge(
          stripe,
          charge,
          "refunded",
        );
        if (revokeResult.totalRevoked > 0) {
          await logActivity(
            "one_time_purchase_revoked",
            `Revoked ${revokeResult.totalRevoked} one-time purchase(s) after full refund`,
            charge.billing_details?.email || undefined,
            { chargeId: charge.id, ...revokeResult },
          );
        }
        // Escalate even if totalRevoked=0: session lookup failure means
        // memo/opl/plan rows could not be checked and may still be live.
        if (revokeResult.sessionLookupFailed) {
          console.error(
            `🚨 [revoke-onetime] OPS ALERT — charge=${charge.id} refunded but Stripe session lookup failed; manually verify memo/opl/plan revocation`,
          );
          await logActivity(
            "one_time_revocation_session_lookup_failed",
            `Stripe session lookup failed during refund revocation — memo/opl/plan rows may not have been revoked`,
            charge.billing_details?.email || undefined,
            { chargeId: charge.id, reason: "refunded", ...revokeResult },
          );
        }
      } catch (revokeErr: any) {
        console.error(
          `❌ One-time purchase revocation failed (charge ${charge.id}): ${revokeErr?.message}`,
        );
      }

      // Try to find the subscription associated with this charge
      if (charge.invoice) {
        try {
          const invoiceId = typeof charge.invoice === 'string' ? charge.invoice : charge.invoice.id;
          const invoice = await stripe.invoices.retrieve(invoiceId);
          const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id;
          
          if (subscriptionId) {
            // Get subscription to find tier info
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            const tier = subscription.metadata?.tierId;

            // SiteScore API refund — suspend tenant + revoke keys.
            if (subscription.metadata?.product === "sitescore_api") {
              const customerId = typeof charge.customer === 'string' ? charge.customer : (charge.customer as any)?.id;
              const sitescoreEmail = subscription.metadata?.email || charge.billing_details?.email || null;
              try {
                const { suspendSitescoreApiAccess } = await import("./sitescore-checkout");
                await suspendSitescoreApiAccess({ email: sitescoreEmail, stripeCustomerId: customerId });
                console.log(`✅ SiteScore API suspended after refund for ${sitescoreEmail || customerId}`);
              } catch (sitescoreSuspendErr: any) {
                console.error(`❌ Failed to suspend SiteScore API on charge.refunded: ${sitescoreSuspendErr?.message}`);
              }
              return res.json({ received: true });
            }
            
            // IMPORTANT: Only process if this is a CLEANBI subscription (has tierId in metadata)
            if (!tier) {
              console.log(`⚠️ Charge ${charge.id} is not a CLEANBI subscription refund (no tierId in metadata) - skipping downgrade`);
              return res.json({ received: true });
            }
            
            const customerId = typeof charge.customer === 'string' ? charge.customer : charge.customer?.id;
            
            // Get customer email - try multiple sources
            let customerEmail = charge.billing_details?.email || charge.receipt_email;
            let firstName = subscription.metadata?.firstName;
            
            if (!customerEmail && customerId) {
              try {
                const customer = await stripe.customers.retrieve(customerId);
                if (!('deleted' in customer)) {
                  customerEmail = customer.email || undefined;
                  firstName = firstName || customer.name?.split(' ')[0];
                }
              } catch (e: any) {
                console.error(`⚠️ Could not fetch customer for refund email: ${e.message}`);
              }
            }
            
            // Downgrade user to free tier — use unified helper so cleanbi +
            // membership columns stay in lock-step (refund must also clear isPro).
            if (customerId) {
              const { updateUserSubscriptionState } = await import("./lib/update-subscription-state");
              const refundDowngrade = await updateUserSubscriptionState({
                stripeCustomerId: customerId,
                tier: 'free',
                status: 'refunded',
              });
              console.log(`✅ User ${customerId} downgraded to FREE due to full refund (rows: ${refundDowngrade.rowsAffected})`);
            }
            
            // Send refund confirmation email
            if (customerEmail) {
              await sendRefundConfirmationEmail({
                email: customerEmail,
                firstName,
                tier,
                amount: refundAmount,
              });
              console.log(`✅ Refund confirmation email sent to ${customerEmail}`);
            }
            
            // Log activity
            await logActivity('refund_processed', `Full refund: $${(refundAmount / 100).toFixed(2)} for ${tier}`, customerEmail || undefined, {
              chargeId: charge.id,
              subscriptionId,
              amount: refundAmount / 100,
              tier,
            });
            
            // Notify admin
            await notifyPurchase({
              type: 'refund',
              productName: `${tier.charAt(0).toUpperCase() + tier.slice(1)} Refund`,
              amount: -refundAmount,
              customerEmail,
            });
          }
        } catch (refundError: any) {
          console.error(`⚠️ Error processing refund webhook: ${refundError.message}`);
        }
      }
    }

    // Funds actually withdrawn (Stripe lost the dispute or merchant accepted
    // it). At this point the money is gone and the buyer no longer paid — so
    // revoke one-time purchase access automatically. This is the auto-revoke
    // counterpart to the "manual on dispute open" policy below: open = alert,
    // funds_withdrawn = revoke.
    if (event.type === "charge.dispute.funds_withdrawn") {
      const dispute = event.data.object as Stripe.Dispute;
      const chargeId =
        typeof dispute.charge === "string" ? dispute.charge : dispute.charge?.id;
      console.warn(
        `💸 Dispute funds withdrawn: ${dispute.id} | charge=${chargeId} | $${(dispute.amount / 100).toFixed(2)}`,
      );
      if (chargeId) {
        try {
          const charge = await stripe.charges.retrieve(chargeId);
          const { revokeOneTimePurchasesForCharge } = await import(
            "./lib/revoke-one-time-purchase"
          );
          const revokeResult = await revokeOneTimePurchasesForCharge(
            stripe,
            charge,
            "disputed",
          );
          if (revokeResult.totalRevoked > 0) {
            await logActivity(
              "one_time_purchase_revoked_dispute",
              `Revoked ${revokeResult.totalRevoked} one-time purchase(s) after dispute funds withdrawn`,
              charge.billing_details?.email || undefined,
              { chargeId, disputeId: dispute.id, ...revokeResult },
            );
          }
          if (revokeResult.sessionLookupFailed) {
            console.error(
              `🚨 [revoke-onetime] OPS ALERT — charge=${chargeId} disputed but Stripe session lookup failed; manually verify memo/opl/plan revocation`,
            );
            await logActivity(
              "one_time_revocation_session_lookup_failed",
              `Stripe session lookup failed during dispute revocation — memo/opl/plan rows may not have been revoked`,
              charge.billing_details?.email || undefined,
              { chargeId, disputeId: dispute.id, reason: "disputed", ...revokeResult },
            );
          }
        } catch (revokeErr: any) {
          console.error(
            `❌ Dispute revocation failed (charge ${chargeId}): ${revokeErr?.message}`,
          );
        }
      }
    }

    // Handle disputes — log + alert ops, do NOT auto-revoke entitlements
    // (the deliverable was already shipped; revocation is a manual decision).
    if (event.type === "charge.dispute.created") {
      const dispute = event.data.object as Stripe.Dispute;
      const amountUsd = (dispute.amount / 100).toFixed(2);
      console.error(`⚠️  Stripe dispute created: ${dispute.id} | charge=${dispute.charge} | $${amountUsd} | reason=${dispute.reason}`);
      try {
        const { sendEmail } = await import("./resend-client");
        const adminAlert = process.env.ADMIN_ALERT_EMAIL || "info@washbizhub.com";
        await sendEmail({
          to: adminAlert,
          subject: `[ALERT] Stripe dispute opened: $${amountUsd} (${dispute.reason})`,
          html: `
            <p><strong>Dispute ID:</strong> ${dispute.id}</p>
            <p><strong>Charge:</strong> ${dispute.charge}</p>
            <p><strong>Amount:</strong> $${amountUsd} ${dispute.currency?.toUpperCase()}</p>
            <p><strong>Reason:</strong> ${dispute.reason}</p>
            <p><strong>Status:</strong> ${dispute.status}</p>
            <p><strong>Evidence due:</strong> ${dispute.evidence_details?.due_by ? new Date(dispute.evidence_details.due_by * 1000).toISOString() : "unknown"}</p>
            <p>Review in Stripe dashboard and submit evidence before the deadline.</p>
          `,
        });
      } catch (alertErr) {
        console.error("Failed to send dispute alert:", alertErr);
      }
    }

    // Handle Stripe Connect account updates (for vendors)
    if (event.type === "account.updated") {
      const account = event.data.object as Stripe.Account;
      console.log(`✅ Stripe Connect account updated: ${account.id}, charges_enabled: ${account.charges_enabled}`);
      // TODO: Update vendor store verification status if charges_enabled
    }

    // Handle successful payouts to vendors
    if (event.type === "payout.paid") {
      const payout = event.data.object as Stripe.Payout;
      console.log(`✅ Payout successful: ${payout.id}, amount: $${(payout.amount / 100).toFixed(2)}`);
      // TODO: Update payout status in database
    }

    // Handle failed payouts to vendors
    if (event.type === "payout.failed") {
      const payout = event.data.object as Stripe.Payout;
      console.error(`❌ Payout failed: ${payout.id}, status: ${payout.status}`);
      // TODO: Alert vendor, update payout status
    }

    // Only mark the event as processed if the entire dispatch succeeded.
    // If any handler threw and reached the outer catch below, we return 500
    // and Stripe will retry the webhook (helpers are idempotent so retries
    // are safe — see the comment near the isEventProcessed check above).
    await markEventProcessed(event.id, event.type);
    res.json({ received: true });
  } catch (error: any) {
    console.error(`❌ Webhook handler error: ${error.message}`);
    console.error("[API Error]", error.message); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

// Alias: /api/webhook uses the exact same handler as /api/webhooks/stripe
// This allows Stripe Dashboard to use either endpoint: https://washbizhub.com/api/webhook
// The main handler at /api/webhooks/stripe processes all events - we just redirect requests here
app.post("/api/webhook", express.raw({ type: 'application/json' }), (req, res, next) => {
  // Log that we received via alias and forward to main handler
  console.log('📥 Stripe webhook received via /api/webhook alias - forwarding to main handler');
  req.url = '/api/webhooks/stripe';
  // Re-dispatch to the main webhook handler
  app._router.handle(req, res, next);
});

// Now apply global JSON parsing for all other routes
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Helmet — production-grade HTTP security headers
import helmet from 'helmet';
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://www.googletagmanager.com", "https://www.google-analytics.com", "https://maps.googleapis.com", "https://js.stripe.com", "https://accounts.google.com", "https://www.clarity.ms", "https://scripts.clarity.ms"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      connectSrc: ["'self'", "https:", "wss:", "ws:"],
      frameSrc: ["'self'", "https://js.stripe.com", "https://accounts.google.com", "https://www.google.com"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  hsts: {
    maxAge: 63072000,
    includeSubDomains: true,
    preload: true,
  },
}));

// Security middleware - Headers, CORS, Input Sanitization
app.use(securityHeaders);
app.use(corsMiddleware);
app.use(sanitizeInput);

// Audit logging middleware - logs all API requests for compliance
app.use('/api', auditLogMiddleware());

// Enterprise rate limiting - different limits per endpoint category
app.use('/api', globalRateLimiter());
app.use('/api/ai', aiRateLimiter());
app.use('/api/gemini', aiRateLimiter());
app.use('/api/chat', aiRateLimiter());
app.use('/api/generate', aiRateLimiter());
app.use('/api/export', exportRateLimiter());
app.use('/api/pdf', exportRateLimiter());
app.use('/api/download', exportRateLimiter());

// Rate limit authentication MUTATION endpoints only (brute force protection)
// NOTE: Do NOT rate limit /api/auth/user or /api/auth/providers - they are called on every page load
// NOTE: /api/auth/login, /api/auth/magic-link, /api/auth/otp, /api/auth/otp/verify are 410 stubs — no rate limiter needed.
app.use('/api/auth/register', authRateLimiter);
app.use('/api/auth/forgot-password', authRateLimiter);
app.use('/api/auth/reset-password', authRateLimiter);
app.use('/api/login', authRateLimiter);
app.use('/api/register', authRateLimiter);

// CORS for Chrome Extension - Allow CLEANBI API calls from Google Maps, LoopNet, BizBuySell
app.use('/api/cleanbi/auto', (req, res, next) => {
  const allowedOrigins = [
    'https://www.google.com',
    'https://maps.google.com',
    'https://www.loopnet.com',
    'https://www.bizbuysell.com',
    'chrome-extension://' // Chrome extension context
  ];
  
  const origin = req.headers.origin || '';
  if (allowedOrigins.some(allowed => origin.startsWith(allowed)) || origin.startsWith('chrome-extension://')) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
  }
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // ── Early listen ──────────────────────────────────────────────────────
  // Open the HTTP socket BEFORE the ~13s of synchronous route registration so
  // the Replit Autoscale startup probe (answered at GET / / /healthz /
  // /__health above) gets a 200 inside the promote window. Previously
  // server.listen() ran only AFTER registerRoutes, so on a cold 2-vCPU
  // container the port opened too late and the deploy failed with
  // "expected port 24678, never opened". The readiness gate above serves a
  // retryable 503 for any non-probe request until registration completes.
  //
  // Port: dev hardcodes 5000 (the Replit dev shell can leak PORT=24678 from
  // the Vite HMR forwarding in .replit, which breaks startup if honored).
  // Prod MUST bind the localPort that .replit maps to externalPort 80 — the
  // exact port the deploy health check probes (currently 5000). The
  // platform-injected PORT env is NOT the probe target and is ignored.
  //
  // Launcher handoff (Aug 2026): in production the process is started via
  // dist/launcher.js, which opens the :5000 socket within ~1ms of process
  // start (before this ~7s bundle even evaluates) and answers probe paths
  // itself. When that launcher is present we take over its already-open
  // socket instead of calling listen() — no EADDRINUSE, no dropped probes.
  // Dev (tsx server/index.ts) has no launcher and uses the original path.
  const isProd = app.get("env") === "production";
  const port = 5000;
  const handoff = (globalThis as any).__launcherHandoff as
    | ((handler: typeof app) => import('http').Server)
    | undefined;
  let server: import('http').Server;
  if (handoff) {
    server = handoff(app);
    console.log(`[BOOT] adopted launcher socket on :${port} (isProd=${isProd}) — registering routes…`);
  } else {
    const { createServer } = await import('http');
    server = createServer(app);
    // Bind-failure handler: a failed listen (e.g. EADDRINUSE) is fatal — without
    // an open socket the Autoscale probe can never pass, so exit fast with a
    // deterministic log instead of hanging until the probe times out.
    server.on('error', (err) => {
      console.error(`[BOOT] FATAL server error on :${port} —`, err);
      process.exit(1);
    });
    server.listen({ port, host: "0.0.0.0" }, () => {
      console.log(`[BOOT] early listen on :${port} (probe-ready, isProd=${isProd}) — registering routes…`);
    });
  }

  // Register blogRoutes FIRST to ensure /api/blog/posts doesn't get caught by :idOrSlug catch-all
  // Session is already initialized above so admin auth works
  blogRoutes(app);
  adminBlogRoutes(app);
  registerSEOMigrationRoute(app);

  await registerRoutes(app, server);

  // Weekly deal digest — fires every 7 days, first run after 24h
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  setTimeout(() => {
    sendWeeklyDealDigest().catch(console.error);
    setInterval(() => sendWeeklyDealDigest().catch(console.error), WEEK_MS);
  }, DAY_MS);
  console.log('[Deal Digest] Weekly scheduler registered — first send in 24h');

  // Deal Alerts scanner — runs every 4 hours, first run after 5 minutes
  const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
  const { runDealAlertScan } = await import('./deal-alerts/scan-job');
  setTimeout(() => {
    runDealAlertScan().catch(e => console.error('[Deal Alerts] initial scan error:', e));
    setInterval(() => runDealAlertScan().catch(e => console.error('[Deal Alerts] scan error:', e)), FOUR_HOURS_MS);
  }, 5 * 60 * 1000);
  console.log('[Deal Alerts] Scanner registered — every 4h, first run in 5 min');

  registerSitemapRoutes(app);

  // ── Platform-strengthening pass (May 2026) ──
  // /api/admin/funnel-stats — conversion funnel admin (S1)
  const { registerFunnelStatsRoutes } = await import("./routes/funnel-stats");
  registerFunnelStatsRoutes(app);

  // /api/admin/homepage-analytics — homepage tool-bucket click report
  // (local DB mirror of `tool_bucket_click`; GA4 optional cross-check).
  // Also registers public POST /api/homepage-tool-clicks (rate-limited).
  const { registerHomepageAnalyticsRoutes } = await import("./routes/homepage-analytics");
  registerHomepageAnalyticsRoutes(app);

  // C — LITE_MEMO ($49) checkout. Auto-hides via /api/lite-memo/config when env not set.
  const { registerLiteMemoRoutes } = await import("./routes/lite-memo");
  registerLiteMemoRoutes(app);

  // D — Admin re-engagement blast tool.
  const { registerAdminBlastRoutes } = await import("./routes/admin-blast");
  registerAdminBlastRoutes(app);

  // B — CLEANBI score follow-up email cron (24-48h after free score, no purchase).
  // Runs alongside the lifecycle cron, same cadence (every 24h, first run +30min).
  const { runCleanbiScoreFollowupScan } = await import("./lib/cleanbi-followup-cron");
  const { wrapScheduler: wrapCbiFollowup } = await import("./lib/scheduler-heartbeat");
  const cbiFollowupTick = wrapCbiFollowup("cleanbi_followup", runCleanbiScoreFollowupScan);
  const FOLLOWUP_MS = 24 * 60 * 60 * 1000;
  setTimeout(() => {
    cbiFollowupTick().catch(e => console.error("[cleanbi-followup-cron] error:", e?.message));
    setInterval(() => {
      cbiFollowupTick().catch(e => console.error("[cleanbi-followup-cron] error:", e?.message));
    }, FOLLOWUP_MS);
  }, 30 * 60 * 1000);
  console.log("[CLEANBI Followup] Scheduler registered — every 24h, first run in 30min");
  // /api/_public/pro-stats — anonymized Pro retention metric on pricing card (S9)
  const { registerProStatsRoute } = await import("./routes/pro-stats");
  registerProStatsRoute(app);
  // /api/seo/laundromats/:state/:city + /api/seo/laundromat-cities (S4 programmatic SEO)
  const { registerStateCitySeoRoutes } = await import("./routes/state-city-seo");
  registerStateCitySeoRoutes(app);

  // 15-min Stripe reconcile cron (S3) — same logic as POST /api/admin/stripe-reconcile,
  // but automatic. Webhook idempotency makes this safe to run on a tight cron.
  // First run after 10 min to let the app warm up.
  const { runStripeReconcile } = await import("./lib/stripe-reconcile");
  const { wrapScheduler } = await import("./lib/scheduler-heartbeat");
  const reconcileTick = wrapScheduler("stripe_reconcile", runStripeReconcile);
  const RECONCILE_MS = 15 * 60 * 1000;
  setTimeout(() => {
    reconcileTick().catch(e => console.error("[reconcile-cron] error:", e?.message));
    setInterval(() => {
      reconcileTick().catch(e => console.error("[reconcile-cron] error:", e?.message));
    }, RECONCILE_MS);
  }, 10 * 60 * 1000);
  console.log("[Stripe Reconcile] Scheduler registered — every 15min, first run in 10min");

  // 30-min paid-but-not-delivered alerter — pages admin when a customer paid
  // but the deliverable (PDF/email) never landed within SLA. Catches everything
  // the reconcile cron can't: PDF gen crashes, Resend bounces, webhook OK but
  // fulfillment row never updated. First run after 12 min so reconcile runs first.
  const { runPaidNotDeliveredScan } = await import("./lib/paid-not-delivered-alerter");
  const { wrapScheduler: wrapPnd } = await import("./lib/scheduler-heartbeat");
  const pndTick = wrapPnd("paid_not_delivered", runPaidNotDeliveredScan);
  const PND_MS = 30 * 60 * 1000;
  setTimeout(() => {
    pndTick().catch(e => console.error("[paid-not-delivered] error:", e?.message));
    setInterval(() => {
      pndTick().catch(e => console.error("[paid-not-delivered] error:", e?.message));
    }, PND_MS);
  }, 12 * 60 * 1000);
  console.log("[Paid-Not-Delivered] Alerter registered — every 30min, first run in 12min");

  // Hourly CLEANBI refund-spike alerter — emails ADMIN_ALERT_EMAIL when
  // refunds exceed >2/hr or >20% of purchases in the window. A data-source
  // outage can auto-refund every purchase without anyone noticing.
  // First run after 20 min so the paid-not-delivered scan goes first.
  const { runRefundSpikeScan } = await import("./lib/cleanbi-refund-spike-alerter");
  const { wrapScheduler: wrapRefundSpike } = await import("./lib/scheduler-heartbeat");
  const refundSpikeTick = wrapRefundSpike("cleanbi_refund_spike", runRefundSpikeScan);
  const REFUND_SPIKE_MS = 60 * 60 * 1000; // 1 hour
  setTimeout(() => {
    refundSpikeTick().catch(e => console.error("[cleanbi-refund-spike] error:", e?.message));
    setInterval(() => {
      refundSpikeTick().catch(e => console.error("[cleanbi-refund-spike] error:", e?.message));
    }, REFUND_SPIKE_MS);
  }, 20 * 60 * 1000);
  console.log("[CLEANBI Refund Spike] Alerter registered — every 60min, first run in 20min");

  // 6-hour Stripe → DB drift scan (third independent safety net). Queries
  // Stripe FIRST and verifies every successful charge has a DB fulfillment
  // row. Catches the May 2026 class of bug where the webhook silently
  // dropped a checkout and no DB row existed for the other scanners to find.
  // First run after 18 min so the reconcile + paid-not-delivered scans go
  // first and resolve the easy stuff before drift pages the admin.
  const { runStripeDriftScan } = await import("./lib/stripe-drift-cron");
  const { wrapScheduler: wrapDrift } = await import("./lib/scheduler-heartbeat");
  const driftTick = wrapDrift("stripe_drift", runStripeDriftScan);
  const DRIFT_MS = 6 * 60 * 60 * 1000;
  setTimeout(() => {
    driftTick().catch((e) => console.error("[stripe-drift-cron] error:", e?.message));
    setInterval(() => {
      driftTick().catch((e) => console.error("[stripe-drift-cron] error:", e?.message));
    }, DRIFT_MS);
  }, 18 * 60 * 1000);
  console.log("[Stripe Drift] Scanner registered — every 6h, first run in 18min");

  // Daily SUBSCRIPTION tier drift scan (fourth safety net). The 6h drift
  // cron above only checks ONE-TIME charges. This one queries Stripe for
  // every user's live subscription state and pages the admin when DB
  // users.subscription_tier disagrees — catches the May 2026 Nat-class
  // bug where a sub.updated webhook drops and a paying customer stays on
  // the free tier (or vice versa). First run after 25min so the other
  // three scanners go first and resolve the easy stuff.
  const { runSubscriptionDriftScan } = await import("./lib/subscription-drift-cron");
  const { wrapScheduler: wrapSubDrift } = await import("./lib/scheduler-heartbeat");
  const subDriftTick = wrapSubDrift("subscription_drift", runSubscriptionDriftScan);
  const SUB_DRIFT_MS = 24 * 60 * 60 * 1000;
  setTimeout(() => {
    subDriftTick().catch((e) => console.error("[subscription-drift] error:", e?.message, e?.stack));
    setInterval(() => {
      subDriftTick().catch((e) => console.error("[subscription-drift] error:", e?.message, e?.stack));
    }, SUB_DRIFT_MS);
  }, 25 * 60 * 1000);
  console.log("[Subscription Drift] Scanner registered — every 24h, first run in 25min");

  // Daily lifecycle email scan (S6) — trial day-5 + winback 30d + anonymous claim
  const { runLifecycleScan } = await import("./lib/lifecycle-cron");
  const { wrapScheduler: wrapLifecycle } = await import("./lib/scheduler-heartbeat");
  const lifecycleTick = wrapLifecycle("lifecycle_emails", runLifecycleScan);
  const LIFECYCLE_MS = 24 * 60 * 60 * 1000;
  setTimeout(() => {
    lifecycleTick().catch(e => console.error("[lifecycle-cron] error:", e?.message));
    setInterval(() => {
      lifecycleTick().catch(e => console.error("[lifecycle-cron] error:", e?.message));
    }, LIFECYCLE_MS);
  }, 30 * 60 * 1000);
  console.log("[Lifecycle Emails] Scheduler registered — every 24h, first run in 30min");

  // Daily retention cleanup for homepage_tool_clicks. Admin report only ever
  // looks at last 30d, so anything older is pure storage cost. Trim to 90d.
  const { runHomepageClicksRetention } = await import("./lib/homepage-clicks-retention");
  const HOMEPAGE_CLICKS_RETENTION_MS = 24 * 60 * 60 * 1000;
  setTimeout(() => {
    runHomepageClicksRetention().catch(e => console.error("[homepage-clicks-retention] error:", e?.message));
    setInterval(() => {
      runHomepageClicksRetention().catch(e => console.error("[homepage-clicks-retention] error:", e?.message));
    }, HOMEPAGE_CLICKS_RETENTION_MS);
  }, 35 * 60 * 1000);
  console.log("[Homepage Clicks Retention] Scheduler registered — every 24h, first run in 35min");

  // 6-hour Upstash Redis quota monitor — checks monthly request usage
  // against the configured UPSTASH_MONTHLY_LIMIT and emails OPS_ALERT_EMAIL
  // when usage crosses 80% or the cap is already exhausted. Uses a
  // DB-persisted monthly baseline so the percentage reflects the billing
  // period, not the server lifetime. First run at boot (above) so the
  // team knows immediately on deploy; recurring check catches mid-month
  // exhaustion that the boot check would miss.
  {
    const { runQuotaMonitorTick } = await import('./lib/upstash-quota-check');
    const QUOTA_MS = 6 * 60 * 60 * 1000;
    // First recurring tick after 6h — boot already ran one check.
    setTimeout(() => {
      runQuotaMonitorTick().catch(e => console.error('[redis-quota-monitor] error:', e?.message));
      setInterval(() => {
        runQuotaMonitorTick().catch(e => console.error('[redis-quota-monitor] error:', e?.message));
      }, QUOTA_MS);
    }, QUOTA_MS);
    console.log('[Redis Quota Monitor] Scheduler registered — every 6h, first run at boot');
  }

  // GET /api/status — health + reconcile telemetry (S3)
  const startTimeMs = Date.now();
  app.get("/api/status", async (_req, res) => {
    try {
      const { getLastReconcile, countPendingPurchases } = await import("./lib/stripe-reconcile");
      const { getLastLifecycleRun } = await import("./lib/lifecycle-cron");
      const { db } = await import("./db");
      const { sql } = await import("drizzle-orm");
      let dbOk = false;
      try { await db.execute(sql`SELECT 1`); dbOk = true; } catch {}
      const reconcile = getLastReconcile();
      const lifecycle = getLastLifecycleRun();
      const pending = await countPendingPurchases();
      res.json({
        ok: dbOk,
        db: dbOk ? "ok" : "fail",
        stripePendingPurchases: pending,
        lastReconcileAt: reconcile.ranAt?.toISOString() ?? null,
        lastReconcileSummary: reconcile.summary,
        lastLifecycleRun: lifecycle,
        uptimeSec: Math.floor((Date.now() - startTimeMs) / 1000),
        nodeVersion: process.version,
        env: process.env.NODE_ENV || "development",
      });
    } catch (err: any) {
      res.status(503).json({ ok: false, error: err?.message || "status check failed" });
    }
  });
  console.log("[Status] /api/status endpoint registered");

  // Weekly security-audit cron (Sundays 03:00 server time). Runs the same
  // shell script humans run before deploys (`bash scripts/security-audit.sh`).
  // Logs HIGH/CRITICAL findings to console + Sentry — no auto-blocking.
  // Anything found = action item for the next dev cycle.
  const SECURITY_AUDIT_CHECK_MS = 60 * 60 * 1000; // hourly check, fires at Sun 03:00
  let lastAuditDay = -1;
  setInterval(() => {
    const now = new Date();
    if (now.getUTCDay() !== 0 || now.getUTCHours() !== 3) return;
    const today = now.getUTCDate();
    if (today === lastAuditDay) return;
    lastAuditDay = today;
    const { spawn } = require("child_process");
    const child = spawn("bash", ["scripts/security-audit.sh"], { cwd: process.cwd() });
    let out = "";
    child.stdout.on("data", (d: Buffer) => { out += d.toString(); });
    child.stderr.on("data", (d: Buffer) => { out += d.toString(); });
    child.on("close", (code: number) => {
      if (code !== 0) {
        console.error(`[security-audit-cron] FOUND HIGH/CRITICAL findings (exit ${code}):\n${out.slice(-2000)}`);
        try { (require("@sentry/node") as any).captureMessage(`Weekly security audit found findings (exit ${code})`, "warning"); } catch {}
      } else {
        console.log("[security-audit-cron] clean — 0 high/critical findings");
      }
    });
  }, SECURITY_AUDIT_CHECK_MS);
  console.log("[Security Audit] Weekly scheduler registered — Sundays 03:00 UTC");

  registerPosRoutes(app);
  registerCustomerPortalRoutes(app);
  registerPromoCodeRoutes(app);

  // Self-service + account-scoped purchase routes (find-my-purchases, my-reports, data export, admin heal)
  const findPurchasesRouter = (await import("./routes/find-purchases")).default;
  const accountReportsRouter = (await import("./routes/account-reports")).default;
  const adminHealStripeRouter = (await import("./routes/admin-heal-stripe")).default;
  app.use("/api", findPurchasesRouter);
  app.use("/api/account", accountReportsRouter);

  // CLEANBI Public API — monthly subscriptions + credit packs.
  // Provisioning happens via webhook dispatch in checkout.session.completed
  // (see handleCleanbiApiSubscription / handleCleanbiApiCreditPack above).
  const { cleanbiApiRouter } = await import("./cleanbi-api-routes");
  app.use("/api/cleanbi-api", cleanbiApiRouter);
  console.log("✅ CLEANBI Public API checkout routes registered (monthly tiers + credit packs)");

  // Self-service one-time "+3 day trial extension" — CTA from trial-ends-tomorrow
  // email and /account UI. Idempotent + one-time-ever per user.
  const extendTrialRouter = (await import("./routes/extend-trial")).default;
  app.use("/api/account/extend-trial", extendTrialRouter);
  app.use("/api", adminHealStripeRouter);
  console.log("✅ Self-service purchase routes registered (find-my-purchases, /my-reports, export-data, heal-stripe-session)");

  const { registerOutcomeFeedbackRoutes } = await import("./routes/outcome-feedback");
  registerOutcomeFeedbackRoutes(app);
  console.log("✅ Outcome feedback routes registered (GET /api/outcome-feedback, POST /api/outcome-feedback/reason)");

  // Universal post-analysis review system — stars + optional comment after any
  // analysis (CLEANBI report, Memo, Service Guy diagnosis, etc). Polymorphic via
  // targetType. May 2026 audit follow-up.
  const reviewsRouter = (await import("./routes/reviews")).default;
  app.use("/api", reviewsRouter);
  console.log("✅ Universal review routes registered (POST /api/reviews, GET /api/reviews/:targetType/:targetId/summary)");

  // SMS preferences — TCPA-gated opt-in for transactional notifications
  // (memo-ready, SBA-pack-ready, deal-alert digest).
  const smsPrefsRouter = (await import("./routes/sms-prefs")).default;
  app.use("/api/me/sms-prefs", smsPrefsRouter);
  console.log("✅ SMS prefs routes registered (GET/PATCH /api/me/sms-prefs)");

  const adminPlatformSettingsRouter = (await import("./routes/admin-platform-settings")).default;
  app.use("/api/admin/platform-settings", adminPlatformSettingsRouter);
  console.log("✅ Admin platform-settings routes registered");

  const blogFeedbackRouter = (await import("./routes/blog-feedback")).default;
  app.use("/api/blog", blogFeedbackRouter);
  console.log("✅ Blog feedback routes registered (POST/GET /api/blog/:postId/feedback)");

  const adminStatsRouter = (await import("./routes/admin-stats")).default;
  app.use("/api/admin", adminStatsRouter);
  console.log("✅ Admin stats routes registered (forum, academy)");

  // Listings Scout — AI agent finds for-sale laundromats every 6h, scores
  // with CLEANBI, and queues for admin approval. See server/services/listings-scout.ts.
  const listingsScoutAdminRouter = (await import("./routes/listings-scout-admin")).default;
  app.use("/api/admin/listings-scout", listingsScoutAdminRouter);
  console.log("✅ Listings Scout admin routes registered (queue, approve, reject, run-now)");

  if (process.env.NODE_ENV === "production" && process.env.PERPLEXITY_API_KEY) {
    const { runListingsScoutScan } = await import("./services/listings-scout");
    const SCOUT_MS = 6 * 60 * 60 * 1000;
    setTimeout(() => {
      runListingsScoutScan().catch(e => console.error("[Listings Scout] cron error:", e?.message));
      setInterval(() => {
        runListingsScoutScan().catch(e => console.error("[Listings Scout] cron error:", e?.message));
      }, SCOUT_MS);
    }, 20 * 60 * 1000);
    console.log("[Listings Scout] Scheduler registered — every 6h, first run in 20min");
  } else {
    console.log("[Listings Scout] Scheduler skipped (dev mode or PERPLEXITY_API_KEY missing) — use /api/admin/listings-scout/run-now to trigger manually");
  }

  const squareRouter = (await import("./routes/square-integration")).default;
  app.use("/api/integrations/square", squareRouter);
  console.log("✅ Square POS integration routes registered (OAuth + sync + revenue)");

  app.use('/api/feedback', feedbackRoutes);
  app.use('/api/referrals', referralRoutes);
  registerSquatchyRoutes(app);
  registerCommunityRoutes(app);
  registerCommunityHighlightsRoutes(app);
  registerWidgetRoutes(app);
  registerGscIndexingRoutes(app);
  registerSeoAdminRoutes(app);
  registerCwvRoutes(app);
  registerClientErrorsRoute(app);
  const { registerVideoTestimonialOfferRoutes } = await import("./routes/video-testimonial-offers");
  registerVideoTestimonialOfferRoutes(app);

  // Laundromat Crawler — DISABLED (35,000+ locations already crawled, ~87% coverage)
  // Was costing ~$115/month in Google Places API calls running 120 calls/day
  // Re-enable manually if needed: import("./laundromat-crawler").then(m => m.scheduleDailyCrawl())
  console.log("🕷️ [Crawler] Disabled — 35,000+ locations already in database. Re-enable manually if needed.");

  // Auth: Clerk + Google One-Tap (OTP endpoints are 410 stubs)
  console.log('✅ Authentication: Clerk + Google One-Tap enabled');

  // Sentry must be wired BEFORE the final error handler so it sees every Express error.
  // Safe to call even when Sentry is not initialized (DSN unset) — it's a no-op handler then.
  if (isSentryActive()) {
    Sentry.setupExpressErrorHandler(app);
  }

  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    // Structured log instead of `throw err` (the old code re-entered the
    // process-level uncaughtException handler, which then either swallowed it
    // silently for ECONNRESETs or just printed [FATAL] without anyone seeing).
    console.error("[ExpressError]", JSON.stringify({
      status,
      message,
      method: req.method,
      url: req.originalUrl,
      stack: err?.stack?.slice(0, 4000),
    }));

    if (!res.headersSent) {
      res.status(status).json({ message });
    }
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  
  // Setup real-time collaboration WebSocket server
  const { setupCollaborationServer, setupLaundryWebSocket } = await import("./collaboration");
  setupCollaborationServer(server);
  setupLaundryWebSocket(server);

  // Seed website templates if needed
  async function seedTemplatesIfNeeded() {
    try {
      const { laundromatTemplates } = await import("./seed-templates.js");
      const existing = await storage.getWebsiteTemplates();
      const existingNames = new Set(existing.map(t => t.name));
      
      // Find templates that don't exist yet
      const newTemplates = laundromatTemplates.filter(t => !existingNames.has(t.name));
      
      if (newTemplates.length > 0) {
        log(`📦 Seeding ${newTemplates.length} new website templates...`);
        for (const template of newTemplates) {
          await storage.createWebsiteTemplate(template);
        }
        log(`✅ Seeded ${newTemplates.length} new templates (total: ${existing.length + newTemplates.length})`);
      } else {
        log(`✅ ${existing.length} templates already in database`);
      }
    } catch (error: any) {
      console.error("⚠️  Error seeding templates:", error.message);
    }
  }
// Google RISC Handler for Cross-Account Protection (CAP)
app.post('/api/risc-handler', async (req, res) => {
  const securityEventToken = req.body;
  console.log('RISC Security Event Received for WashBizHub:', securityEventToken);
  res.status(202).send('Accepted'); // Required 202 status for Google pings
});
  // The HTTP socket was already opened at the top of this IIFE (early listen)
  // so the Autoscale startup probe passes before route registration. All
  // routes are now mounted — flip the readiness gate and kick off the
  // post-listen initialization (migrations, Redis, cache, seeders, schedulers).
  clearTimeout(READINESS_WATCHDOG);
  serverReady = true;
  console.log(`[BOOT] routes registered — server ready on :${port}`);
  void (async () => {
    const addr = server.address();
    console.log(`[BOOT] post-listen init starting. address=${JSON.stringify(addr)} port=${port}`);
    log(`serving on port ${port}`);
    
    // Initialize CLEANBI infrastructure
    const { runDatabaseMigrations } = await import('./db-migrations');
    await runDatabaseMigrations(); // Ensure critical tables exist
    
    const { initializeRedis } = await import('./redis-connection');
    await initializeRedis(); // Redis connection (with graceful fallback)

    // Proactive quota check — logs current Upstash usage and sends an
    // OPS_ALERT_EMAIL if the monthly cap is exhausted or above 80 %.
    try {
      const { runBootQuotaCheck } = await import('./lib/upstash-quota-check');
      await runBootQuotaCheck();
    } catch (err: any) {
      console.error('[startup] upstash quota check failed (non-fatal):', err?.message || err);
    }

    await initializeCacheLayer(); // Cache layer (uses Redis if available)

    // Cart-abandonment queue worker (BullMQ). No-ops if REDIS_URL is unset,
    // so dev environments without Redis stay functional.
    try {
      const { startCartAbandonmentWorker } = await import('./queues/cart-abandonment-queue');
      await startCartAbandonmentWorker();
    } catch (err: any) {
      console.error('[startup] cart-abandonment worker boot failed:', err?.message || err);
    }
    
    // Seed tenants (WashBizHub, StrokeRecoveryAcademy, HawgWash)
    const { seedTenants } = await import('./seed-tenants');
    await seedTenants();
    
    // Seed real laundromat listings (5 verified real listings)
    const { seedRealListings } = await import('./seed-real-listings');
    await seedRealListings();
    
    // Seed enterprise demo data (premium brokers, featured listings)
    const { seedEnterpriseDemos } = await import('./seed-enterprise-demos');
    await seedEnterpriseDemos();

    const { seedMachineSpecsCatalog } = await import('./seed-machine-specs');
    await seedMachineSpecsCatalog();

    const { seedCityGuides } = await import('./seed-city-guides');
    await seedCityGuides();

    const { seedPillarSeoBlogs } = await import('./seed-pillar-seo-blogs');
    await seedPillarSeoBlogs();

    const { seedEquipmentVaultBlog } = await import('./seed-equipment-vault-blog');
    await seedEquipmentVaultBlog();

    const { seedUsedEquipmentBlog } = await import('./seed-used-equipment-blog');
    await seedUsedEquipmentBlog();

    // Equipment listings seeder disabled — marketplace is user-generated only
    // const { seedEquipmentListings } = await import('./seed-equipment-listings');
    // await seedEquipmentListings();

    const { seedToolBlogs } = await import('./seed-tool-blogs');
    await seedToolBlogs().catch((e: any) => console.log('Tool blogs seed skipped:', e.message));

    const { seedPremiumBlogs } = await import('./seed-cleanbi-premium-blogs');
    await seedPremiumBlogs(true).catch((e: any) => console.log('Premium blogs seed skipped:', e.message));

    const { seedProductBlogs } = await import('./seed-product-blogs');
    await seedProductBlogs().catch((e: any) => console.log('Product blogs seed skipped:', e.message));

    const { seedAffiliateProductBlogs } = await import('./seed-affiliate-product-blogs');
    await seedAffiliateProductBlogs().catch((e: any) => console.log('Affiliate blogs seed skipped:', e.message));

    // Repair broken/missing hero images on published posts (runs after all blog
    // seeders so newly inserted posts are covered). Idempotent — only fixes broken refs.
    const { backfillBlogImages } = await import('./backfill-blog-images');
    await backfillBlogImages().catch((e: any) => console.log('Blog image backfill skipped:', e.message));

    // Jobs seeder disabled — jobs board is user-generated only

    const { seedForum } = await import('./seed-forum');
    await seedForum().catch((e: any) => console.log('Forum seed skipped:', e.message));
    
    await seedTemplatesIfNeeded();
    
    // Start listing expiration scheduler (90-day free listings, subscription tiers)
    const { startExpirationScheduler } = await import('./listing-expiration-scheduler');
    startExpirationScheduler();

    // Re-submit every sitemap to Google Search Console on each prod boot.
    // Idempotent — Google treats repeats as recrawl hints. Skipped in dev
    // unless GSC_FORCE_SUBMIT is set.
    import('./lib/gsc-service-account')
      .then(({ submitAllSitemapsToGsc }) => submitAllSitemapsToGsc())
      .catch((e) => console.log('[gsc] sitemap submit skipped:', e?.message));

    // T4 SEO push — daily GSC sitemap re-submission cron.
    // Boot-time submit above handles freshly-deployed sites; this keeps
    // long-running prod boots resubmitting every 24h.
    import('./lib/gsc-cron')
      .then(({ startGscDailyCron }) => startGscDailyCron())
      .catch((e) => console.log('[gsc-cron] start skipped:', e?.message));

    // Start monthly content freshener (Gemini Flash — keeps all 800+ posts ranking-fresh)
    const { startContentFreshener } = await import('./content-freshener');
    startContentFreshener();
    
    // MANUAL SEO MODE: Auto-indexing disabled to prevent quota exhaustion
    // Use AdminBar "Index Now" button for manual submissions
    // const { startIndexingScheduler } = await import('./indexing-scheduler');
    // await startIndexingScheduler();
    console.log('📋 SEO Mode: Manual indexing enabled. Use AdminBar to submit URLs.');

    const { startOptimizer } = await import('./seo-auto-optimizer');
    startOptimizer();
    if (process.env.ENABLE_SEO_OPTIMIZER === '1') {
      console.log('📊 SEO Auto-Optimizer: Weekly rank tracking + optimization active');
    }
    
    // Auto-run SEO migration (idempotent - skips if already optimized)
    autoRunSEOMigration().catch(err => console.error('SEO migration error:', err));
    
    // SEO/AEO/GEO/E-E-A-T metadata is generated on demand by the hardened
    // SSR layer. The old startup audit hook was removed with the legacy
    // static-page scanner; do not invoke a missing export during boot.
    
    // LinkGuardian: Auto-detect and fix broken partner links on every startup
    try {
      const { runLinkGuardian } = await import('./link-guardian');
      await runLinkGuardian();
    } catch (e) {
      console.error('[LinkGuardian] Startup error (non-fatal):', e);
    }

    // Weekly Deal Digest scheduler is registered once near line ~2208 inside
    // the same async block. Don't re-register here — duplicate scheduler caused
    // 3x emails per cycle (fixed May 2026).

    // Welcome drip sequence
    const { startDripScheduler } = await import("./welcome-drip");
    startDripScheduler();

    // CLEANBI Re-engagement — daily check for logged-in users who graded an
    // A or B address 5–7 days ago and haven't been followed up. Per-row
    // idempotency via cleanbi_usage.metadata.reengagementSentAt.
    const { sendCleanbiReengagement } = await import("./cleanbi-reengagement");
    const REENGAGE_INTERVAL_MS = 24 * 60 * 60 * 1000;
    setTimeout(async () => {
      try {
        await sendCleanbiReengagement();
      } catch (err) {
        console.error("[CLEANBI Reengagement] Initial run error:", err);
      }
      setInterval(() => {
        sendCleanbiReengagement().catch((err) => console.error("[CLEANBI Reengagement] Scheduler error:", err));
      }, REENGAGE_INTERVAL_MS);
      console.log("[CLEANBI Reengagement] Daily scheduler registered");
    }, 10 * 60 * 1000);

    // CLEANBI Outcome Capture — 7-day post-analysis follow-up asking "Did you
    // move forward?" for ALL grades (not just A/B). Responses feed back into
    // engine calibration via cleanbi_usage.metadata.outcomeResponse.
    const { sendCleanbiOutcomeCapture } = await import("./cleanbi-outcome-capture");
    const OUTCOME_INTERVAL_MS = 24 * 60 * 60 * 1000;
    setTimeout(async () => {
      try {
        await sendCleanbiOutcomeCapture();
      } catch (err) {
        console.error("[CLEANBI Outcome Capture] Initial run error:", err);
      }
      setInterval(() => {
        sendCleanbiOutcomeCapture().catch((err) => console.error("[CLEANBI Outcome Capture] Scheduler error:", err));
      }, OUTCOME_INTERVAL_MS);
      console.log("[CLEANBI Outcome Capture] Daily scheduler registered");
    }, 15 * 60 * 1000);

    // Listing alerts — hourly check for new matches
    const { processListingAlerts } = await import("./listing-alerts");
    const ALERT_INTERVAL_MS = 60 * 60 * 1000;
    setTimeout(async () => {
      try {
        const result = await processListingAlerts();
        console.log(`[Listing Alerts] Processed ${result.processed} searches, sent ${result.sent} emails`);
      } catch (err) {
        console.error('[Listing Alerts] Initial run error:', err);
      }
      setInterval(async () => {
        try {
          const result = await processListingAlerts();
          console.log(`[Listing Alerts] Processed ${result.processed} searches, sent ${result.sent} emails`);
        } catch (err) {
          console.error('[Listing Alerts] Scheduler error:', err);
        }
      }, ALERT_INTERVAL_MS);
      console.log('[Listing Alerts] Hourly scheduler registered');
    }, 5 * 60 * 1000);

  })().catch((e) => console.error('[BOOT] post-listen init error:', e));

  const gracefulShutdown = async (signal: string) => {
    console.log(`\n[${signal}] Shutting down gracefully...`);
    try {
      server.close(() => {
        console.log('[shutdown] HTTP server closed');
      });
      const { closeRedis } = await import("./redis-connection");
      await closeRedis();
      console.log('[shutdown] Redis disconnected');
    } catch (err) {
      console.error('[shutdown] Error during cleanup:', err);
    }
    setTimeout(() => process.exit(0), 3000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
})().catch((err) => {
  // Fail fast if boot throws BEFORE the readiness gate flips: the socket is
  // already open, so a partially-initialized app must not be left to serve
  // traffic (the 90s watchdog would otherwise flip serverReady and let real
  // requests hit unmounted routes). Crash so Autoscale does not promote it.
  if (!serverReady) {
    console.error('[BOOT] FATAL boot error before server ready — exiting', err);
    process.exit(1);
  }
  // After readiness, a late error is non-fatal — keep serving.
  console.error('[BOOT] post-ready boot error (non-fatal):', err);
});
