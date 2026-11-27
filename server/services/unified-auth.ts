/**
 * Unified Authentication Service
 * Enterprise-grade auth supporting multiple providers:
 *
 * Priority Order:
 * 1. Clerk auth (primary — validates JWT session cookie)
 * 2. Session-based auth (session.userId set by magic-link / signup flows)
 *
 * Passport-based auth (Google OAuth redirect, Replit OIDC) was removed after
 * the Clerk migration. No Passport strategies are registered; passport
 * middleware is not mounted.
 */

import { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { db } from "../db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface AuthenticatedUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  subscriptionTier: string;
  role?: string;
  isAdmin?: boolean;
  authProvider: 'cloudflare-access' | 'google' | 'replit' | 'session' | 'email-otp';
}

export interface AuthResult {
  authenticated: boolean;
  user?: AuthenticatedUser;
  provider?: string;
  error?: string;
}

class UnifiedAuthService {
  /**
   * Authenticate request using all available methods
   */
  async authenticate(req: Request): Promise<AuthResult> {
    // 0. Try Clerk auth (primary — validates JWT session cookie)
    const clerkResult = await this.tryClerkAuth(req);
    if (clerkResult.authenticated) {
      return clerkResult;
    }

    // 1. Try session-based auth (session.userId set by magic-link / signup flows)
    const sessionResult = await this.trySession(req);
    if (sessionResult.authenticated) {
      return sessionResult;
    }

    // Not authenticated
    return { authenticated: false };
  }

  /**
   * Check for Clerk authentication via session token (primary provider)
   */
  private async tryClerkAuth(req: Request): Promise<AuthResult> {
    try {
      const auth = getAuth(req);
      if (!auth || !auth.userId) {
        return { authenticated: false };
      }

      // sessionClaims.userId = legacy Replit Auth subject ID (for migrated users)
      //                         or Clerk native ID (for new users after migration)
      // Use this for local DB lookups — NEVER use auth.userId for DB queries
      const userId = auth.sessionClaims?.userId || auth.userId;

      // Look up the user by the bridge column (users.id)
      let [dbUser] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

      // JIT provisioning: create a local row for first-time Clerk users
      if (!dbUser) {
        const email = (auth.sessionClaims?.email as string | undefined) || '';
        const [inserted] = await db
          .insert(users)
          .values({
            id: userId,
            email,
            subscriptionTier: 'free',
          })
          .onConflictDoNothing()
          .returning();
        if (inserted) {
          dbUser = inserted;
        } else {
          [dbUser] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
        }
      }

      if (!dbUser) {
        return { authenticated: false };
      }

      return {
        authenticated: true,
        user: {
          id: dbUser.id,
          email: dbUser.email,
          firstName: dbUser.firstName || (auth.sessionClaims?.firstName as string | undefined) || undefined,
          lastName: dbUser.lastName || (auth.sessionClaims?.lastName as string | undefined) || undefined,
          profileImageUrl: dbUser.profileImageUrl || undefined,
          subscriptionTier: dbUser.subscriptionTier || 'free',
          role: dbUser.role || undefined,
          isAdmin: dbUser.isAdmin === true,
          authProvider: 'replit', // keep 'replit' for compatibility; Clerk is the new issuer
        },
        provider: 'clerk',
      };
    } catch (error) {
      // Clerk middleware not yet loaded or session not yet available — treat as unauthenticated
      return { authenticated: false };
    }
  }

  /**
   * Check for session-based authentication (session.userId)
   */
  private async trySession(req: Request): Promise<AuthResult> {
    try {
      const session = (req as any).session;
      const userId = session?.userId;
      
      if (!userId) {
        return { authenticated: false };
      }

      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user) {
        return { authenticated: false };
      }

      const provider = session.authProvider || 
                       (session.googleAuth ? 'google' : 
                        session.otpAuth ? 'email-otp' : 'session');

      return {
        authenticated: true,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName || undefined,
          lastName: user.lastName || undefined,
          profileImageUrl: user.profileImageUrl || undefined,
          subscriptionTier: user.subscriptionTier || 'free',
          role: user.role || undefined,
          isAdmin: user.isAdmin === true,
          authProvider: provider as any,
        },
        provider,
      };
    } catch (error) {
      console.error('Session auth error:', error);
      return { authenticated: false, error: String(error) };
    }
  }

  /**
   * Get the best login URL based on configuration
   */
  getLoginUrl(redirectPath: string = '/command-center'): string {
    return `/sign-in?redirect_url=${encodeURIComponent(redirectPath)}`;
  }

  /**
   * Get logout URL
   */
  getLogoutUrl(): string {
    return '/api/logout';
  }

  /**
   * Get all configured auth providers
   */
  getConfiguredProviders(): string[] {
    const providers: string[] = ['replit', 'email-otp'];
    
    if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      providers.push('google');
    }
    
    return providers;
  }
}

export const unifiedAuth = new UnifiedAuthService();

/**
 * Extract the authenticated user's id from a request, regardless of which
 * auth provider (Replit OIDC, Google OAuth, email OTP, session) attached it.
 *
 * Returns null when no authenticated user is present. MUST be called only
 * inside handlers protected by `requireAuth` / `requireAdmin` if you need
 * to assert presence — at which point a null result indicates a programmer
 * error (auth middleware was skipped) and the caller should return 401.
 */
export function getUserId(req: Request): string | null {
  const u = (req as any).user;
  if (!u) return null;
  return u.claims?.sub || u.sub || u.id || null;
}

/**
 * Middleware: Require authentication (any provider)
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const result = await unifiedAuth.authenticate(req);
  
  if (!result.authenticated) {
    res.status(401).json({ 
      error: "Authentication required",
      loginUrl: unifiedAuth.getLoginUrl(req.originalUrl),
    });
    return;
  }
  
  // Set unified user object on request
  req.user = result.user;
  // Also set claims for backwards compatibility with code expecting req.user.claims.sub
  if (req.user) {
    req.user.claims = { sub: result.user!.id, email: result.user!.email };
    req.user.sub = result.user!.id;
  }
  req.authProvider = result.provider;
  next();
}

/**
 * Middleware: Optional authentication - sets user if available
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const result = await unifiedAuth.authenticate(req);
  
  if (result.authenticated && result.user) {
    req.user = result.user;
    // Also set claims for backwards compatibility
    if (req.user) {
      req.user.claims = { sub: result.user.id, email: result.user.email };
      req.user.sub = result.user.id;
    }
    req.authProvider = result.provider;
  } else {
    // Defensively clear any stale auth state set by upstream middleware so
    // downstream handlers can rely on "req.user truthy ⇔ authenticated".
    delete (req as any).user;
    delete (req as any).authProvider;
  }

  next();
}

/**
 * Middleware: Require admin role
 */
export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const result = await unifiedAuth.authenticate(req);
  
  if (!result.authenticated) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  
  // Check admin by isAdmin flag, role, or email allowlist (parity with prior inline checks)
  const adminEmails = ['nick@washbizhub.com', 'rzrbackreb444@gmail.com', 'thelaundromatfb@gmail.com'];
  const isAdmin = result.user?.isAdmin === true ||
                  result.user?.role === 'admin' || 
                  result.user?.role === 'superadmin' ||
                  adminEmails.includes(result.user?.email?.toLowerCase() || '');
  
  if (!isAdmin) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  
  req.user = result.user;
  if (req.user) {
    req.user.claims = { sub: result.user!.id, email: result.user!.email };
    req.user.sub = result.user!.id;
  }
  req.authProvider = result.provider;
  next();
}
