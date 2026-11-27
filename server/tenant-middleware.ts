/**
 * Multi-Tenant Middleware
 * 
 * Resolves the current tenant based on request domain/subdomain
 * Powers WashBizHub.com
 */

import type { Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import type { Tenant } from "@shared/schema";

// Extend Express Request to include tenant
declare global {
  namespace Express {
    interface Request {
      tenant?: Tenant;
    }
  }
}

// In-memory tenant cache: kills boot-race Neon WS log noise + saves a query per request.
// 5-minute TTL is fine — tenant rows almost never change at runtime; on edit, restart picks up.
const TENANT_CACHE = new Map<string, { tenant: Tenant | undefined; expiresAt: number; cachedAt: number }>();
const TENANT_CACHE_TTL_MS = 5 * 60 * 1000;
const TENANT_STALE_MAX_MS = 15 * 60 * 1000; // serve stale only up to 15min past TTL on transient errors

// In-flight promise dedupe so a cache-miss burst (e.g. boot) coalesces into one DB query.
const TENANT_INFLIGHT = new Map<string, Promise<Tenant | undefined>>();

function isTransientErr(err: any): boolean {
  const msg = err?.error?.message || err?.message || String(err);
  return /ECONNRESET|socket hang up|socket disconnected|helium|Failed query|terminating connection|Connection terminated|fetch failed|ErrorEvent/.test(msg);
}

async function getTenantCached(domain: string): Promise<Tenant | undefined> {
  const now = Date.now();
  const hit = TENANT_CACHE.get(domain);
  if (hit && hit.expiresAt > now) return hit.tenant;

  const inflight = TENANT_INFLIGHT.get(domain);
  if (inflight) return inflight;

  const p = (async () => {
    try {
      const tenant = await storage.getTenantByDomain(domain);
      TENANT_CACHE.set(domain, { tenant, expiresAt: now + TENANT_CACHE_TTL_MS, cachedAt: now });
      return tenant;
    } catch (err) {
      // Serve stale ONLY on classified transient errors AND only within the
      // bounded stale window. Persistent failures or genuinely missing tenants
      // must surface so we don't mask real config drift forever.
      if (hit && isTransientErr(err) && now - hit.cachedAt < TENANT_STALE_MAX_MS) {
        return hit.tenant;
      }
      throw err;
    } finally {
      TENANT_INFLIGHT.delete(domain);
    }
  })();
  TENANT_INFLIGHT.set(domain, p);
  return p;
}

/**
 * Extract domain from request
 * Handles various deployment scenarios:
 * - Production: washbizhub.com
 * - Development: localhost, *.replit.dev
 * - Preview: *.replit.app
 */
function extractDomain(req: Request): string {
  const host = req.headers.host || req.hostname;
  
  // Handle port numbers in development
  const domain = host.split(':')[0];
  
  // For Replit development/preview environments
  if (domain.includes('replit.dev') || domain.includes('replit.app') || domain === 'localhost') {
    // Check for explicit tenant header (useful for testing)
    const tenantHeader = req.headers['x-tenant-domain'] as string;
    if (tenantHeader) {
      return tenantHeader;
    }
    
    // Default to WashBizHub for development
    return 'washbizhub.com';
  }
  
  return domain;
}

/**
 * Tenant Resolution Middleware
 * 
 * Attaches req.tenant to every request based on domain
 * Falls back to WashBizHub if tenant not found
 */
export async function resolveTenant(req: Request, res: Response, next: NextFunction) {
  try {
    const domain = extractDomain(req);
    
    // Look up tenant by domain (cached)
    const tenant = await getTenantCached(domain);
    
    if (tenant && tenant.isActive) {
      req.tenant = tenant;
    } else {
      // Fallback: Try to get WashBizHub tenant
      const fallbackTenant = await getTenantCached('washbizhub.com');
      if (fallbackTenant) {
        req.tenant = fallbackTenant;
      } else {
        // No tenant found - this shouldn't happen in production
        console.error(`❌ No tenant found for domain: ${domain} (and no fallback available)`);
        return res.status(503).json({ 
          message: "Platform configuration error. Please contact support.",
          code: "TENANT_NOT_FOUND"
        });
      }
    }
    
    
    next();
  } catch (error) {
    // Suppress transient WebSocket/connection errors from Neon serverless
    // error may be an ErrorEvent (from ws library) rather than a standard Error
    const errMsg = (error as any)?.error?.message || (error as any)?.message || String(error);
    const isTransient = errMsg?.includes('ECONNRESET') || errMsg?.includes('socket hang up') || 
      errMsg?.includes('socket disconnected') || errMsg?.includes('helium') ||
      errMsg?.includes('Failed query') || errMsg?.includes('terminating connection') ||
      errMsg?.includes('Connection terminated') || errMsg?.includes('fetch failed') ||
      String(error).includes('ErrorEvent');
    if (!isTransient) {
      console.error("❌ Tenant resolution error:", errMsg);
    }
    
    // Don't block request - continue without tenant
    // This allows health checks and static assets to work
    next();
  }
}

/**
 * Require Tenant Middleware
 * 
 * Use this for routes that MUST have a tenant context
 * Returns 503 if no tenant is available
 */
export function requireTenant(req: Request, res: Response, next: NextFunction) {
  if (!req.tenant) {
    return res.status(503).json({ 
      message: "Platform not available. Please check your domain configuration.",
      code: "TENANT_REQUIRED"
    });
  }
  next();
}

/**
 * Helper: Get tenant-specific AI knowledge base path
 */
export function getAiKnowledgeBasePath(tenant?: Tenant): string {
  if (!tenant) {
    return 'laundromat-bible'; // Default fallback
  }
  return tenant.aiKnowledgeBasePath || 'laundromat-bible';
}

/**
 * Helper: Get tenant-specific Amazon catalog type
 */
export function getAmazonCatalogType(tenant?: Tenant): string {
  if (!tenant) {
    return 'commercial_laundry'; // Default fallback
  }
  return tenant.amazonCatalogType || 'commercial_laundry';
}

/**
 * Helper: Check if feature is enabled for tenant
 */
export function isTenantFeatureEnabled(tenant: Tenant | undefined, feature: keyof Tenant): boolean {
  if (!tenant) return false;
  return tenant[feature] === true;
}
