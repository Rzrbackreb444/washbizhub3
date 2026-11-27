import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import { db } from "./db";
import { users, notifications } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { randomBytes } from "crypto";
import { sendEmail as sendEmailViaResend } from "./resend-client";
import { sendFreeWelcomeEmail } from "./subscription-emails";
import { rateLimitMiddleware } from "./redis-rate-limiter";

const authRateLimit = (maxRequests: number, windowMs: number) =>
  rateLimitMiddleware(maxRequests, windowMs, "auth");

async function createWelcomeNotification(userId: string): Promise<void> {
  try {
    const existing = await db.select({ id: notifications.id })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.type, "welcome")))
      .limit(1);
    if (existing.length > 0) return;
    await db.insert(notifications).values({
      userId,
      type: "welcome",
      title: "Welcome to WashBizHub",
      message: "You now have access to CLEANBI location scoring, marketplace listings, calculators, and more. Explore the platform and reach out if you need anything.",
    });
  } catch (err) {
    console.error("[auth] Failed to create welcome notification:", err);
  }
}

// Email sending helper with fallback
async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  console.log(`📧 Sending auth email to: ${to}, subject: ${subject}`);
  const result = await sendEmailViaResend({ to, subject, html });
  if (!result.success) {
    console.error("❌ Auth email send failed:", result.error);
    throw new Error(result.error || "Failed to send email");
  }
  console.log(`✅ Auth email sent successfully to ${to}, id: ${result.messageId}`);
}

const router = Router();

// ---------------------------------------------------------------------------
// CSRF guard for session-establishing login endpoints.
// An attacker can host a page that auto-submits an HTML form to these routes,
// causing the victim's browser to open a fresh authenticated session for the
// attacker's account (login CSRF).  SameSite=lax only blocks the *sending*
// of an existing cookie — it does not prevent the victim's browser from
// accepting a new session cookie returned in the response.
//
// We reject any POST whose Origin header is present but does not belong to a
// trusted host.  When Origin is absent we fall back to Referer.  Requests
// with neither header are rejected in production; in development (where
// curl / Postman etc. are common) we allow them.
//
// The trusted host list is driven by the AUTH_TRUSTED_HOSTS env var
// (comma-separated) so it can be updated without a code deploy.  The
// hardcoded defaults are the current production and alias domains.
// ---------------------------------------------------------------------------
const DEFAULT_TRUSTED_HOSTS = [
  "washbizhub.com",
  "www.washbizhub.com",
  "washbizhub.xyz",
  "www.washbizhub.xyz",
];

function buildTrustedHostSet(): Set<string> {
  const envHosts = process.env.AUTH_TRUSTED_HOSTS;
  if (envHosts) {
    const parsed = envHosts.split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
    return new Set([...DEFAULT_TRUSTED_HOSTS, ...parsed]);
  }
  return new Set(DEFAULT_TRUSTED_HOSTS);
}

const TRUSTED_HOSTS = buildTrustedHostSet();

function isAllowedOriginHost(host: string): boolean {
  const lower = host.toLowerCase();
  // Exact match against known production domains
  if (TRUSTED_HOSTS.has(lower)) return true;
  // Replit dev / preview subdomains (*.replit.dev, *.repl.co, *.replit.app)
  if (lower.endsWith(".replit.dev") || lower.endsWith(".repl.co") || lower.endsWith(".replit.app")) return true;
  // Local development
  if (lower === "localhost" || lower === "127.0.0.1") return true;
  return false;
}

function loginCsrfGuard(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers["origin"];
  const referer = req.headers["referer"];
  const isProd = process.env.NODE_ENV === "production";

  const headerToCheck = origin || referer;

  if (!headerToCheck) {
    // No Origin or Referer — allow only in non-production (curl, Postman, dev tools)
    if (isProd) {
      return res.status(403).json({ error: "Forbidden: missing Origin header" });
    }
    return next();
  }

  let host: string;
  try {
    host = new URL(headerToCheck).hostname;
  } catch {
    return res.status(403).json({ error: "Forbidden: malformed Origin header" });
  }

  if (!isAllowedOriginHost(host)) {
    return res.status(403).json({ error: "Forbidden: cross-origin request rejected" });
  }

  next();
}

// Generate a random token
function generateToken(): string {
  return randomBytes(32).toString("hex");
}

// ==================== PER-EMAIL RATE LIMITING FOR EMAIL-SENDING ENDPOINTS ====================
// Protects /forgot-password and /send-verification against targeted email-abuse and
// resource exhaustion (repeated bcrypt work + Resend quota burn for a single victim address).
// Complements the IP-keyed authRateLimit middleware already on those routes.

const emailSendAttempts = new Map<string, { count: number; resetAt: number }>();
const EMAIL_SEND_LIMIT = 5;   // max requests per email address
const EMAIL_SEND_WINDOW = 15 * 60 * 1000; // 15-minute window

function checkEmailSendRateLimit(email: string): boolean {
  const now = Date.now();
  const entry = emailSendAttempts.get(email);
  if (!entry || now >= entry.resetAt) {
    emailSendAttempts.set(email, { count: 1, resetAt: now + EMAIL_SEND_WINDOW });
    return true;
  }
  if (entry.count >= EMAIL_SEND_LIMIT) return false;
  entry.count++;
  return true;
}

// Prune stale entries every 15 minutes to avoid unbounded memory growth.
setInterval(() => {
  const now = Date.now();
  emailSendAttempts.forEach((v, k) => { if (now >= v.resetAt) emailSendAttempts.delete(k); });
}, EMAIL_SEND_WINDOW);

// ==================== DISPOSABLE EMAIL BLOCKING ====================
// Prevent abuse by blocking throwaway email domains
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "tempmail.com", "10minutemail.com", "guerrillamail.com", "mailinator.com",
  "throwaway.email", "yopmail.com", "temp-mail.org", "fakeinbox.com",
  "maildrop.cc", "getnada.com", "trashmail.com", "mailnesia.com",
  "tmpmail.net", "tmpmail.org", "dispostable.com", "mailcatch.com",
  "inboxkitten.com", "sharklasers.com", "guerrillamailblock.com",
  "tempinbox.com", "mohmal.com", "emailondeck.com", "tempmailaddress.com",
  "fakemail.net", "spamgourmet.com", "mytemp.email", "dropmail.me",
  "harakirimail.com", "discard.email", "33mail.com", "jetable.org",
  "spam4.me", "binkmail.com", "bobmail.info", "chammy.info",
  "devnullmail.com", "disposableinbox.com", "emailsensei.com",
  "filzmail.com", "getairmail.com", "incognitomail.org", "mailexpire.com",
  "mailforspam.com", "mailnull.com", "mailsac.com", "mintemail.com",
  "nomail.xl.cx", "nospam.ze.tc", "owlymail.com", "pepbot.com",
  "rmqkr.net", "rppkn.com", "safetymail.info", "spambox.us",
  "spamfree24.org", "spamherelots.com", "tempemail.net", "tempsky.com",
  "wegwerfmail.de", "wegwerfmail.net", "wegwerfmail.org", "yepmail.net"
]);

function isDisposableEmail(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain) return false;
  
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) return true;
  
  // Also block common patterns
  const suspiciousPatterns = [
    /^tempmail/i, /^fakeemail/i, /^throwaway/i, /^disposable/i,
    /10minute/i, /guerrilla/i, /^trash/i, /^spam/i
  ];
  return suspiciousPatterns.some(pattern => pattern.test(domain));
}

// ==================== AUTH PROVIDERS ENDPOINT ====================

// GET /api/auth/providers - Available authentication methods
router.get("/providers", (req: Request, res: Response) => {
  res.json({
    primary: 'clerk',
    providers: ['clerk'],
    note: 'Authentication is now handled by Clerk. Legacy email-OTP, magic-link, and Google-redirect flows have been removed.',
    security: {
      rateLimiting: true,
      bruteForceProtection: true,
      secureSession: true,
    }
  });
});

// ==================== 6-DIGIT OTP AUTHENTICATION ====================

// POST /api/auth/otp/request - REMOVED: 410 Gone
// This endpoint was the sole caller for the legacy OTP login flow (login.tsx / auth.tsx).
// Those pages have been deleted. Authentication is now handled by Clerk.
router.post("/otp/request", (_req: Request, res: Response) => {
  res.status(410).json({ error: "Gone. This authentication method has been removed. Please use Clerk sign-in." });
});

// POST /api/auth/otp/verify - REMOVED: 410 Gone
// This endpoint was the sole caller for the legacy OTP login flow (login.tsx / auth.tsx).
// Those pages have been deleted. Authentication is now handled by Clerk.
router.post("/otp/verify", (_req: Request, res: Response) => {
  res.status(410).json({ error: "Gone. This authentication method has been removed. Please use Clerk sign-in." });
});

// ==================== EMAIL/PASSWORD AUTHENTICATION ====================

// POST /api/auth/signup - Create account with email/password
router.post("/signup", authRateLimit(5, 60000), async (req: Request, res: Response) => {
  try {
    const { email, password, firstName, lastName, tosAccepted } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    // Active TOS acceptance — /signup always creates a new user, so we always
    // require the explicit tick.
    if (tosAccepted !== true) {
      return res.status(400).json({
        error: "You must agree to the Terms of Service to create an account.",
        code: "TOS_REQUIRED",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    
    if (existingUser.length > 0) {
      // Check if they have a password (email/password user) or just OAuth
      if (existingUser[0].passwordHash) {
        return res.status(400).json({ error: "An account with this email already exists. Please sign in." });
      } else {
        // User exists via a password-less method (Google OAuth, magic link, etc.).
        // Adding a password without first authenticating as that user would allow
        // an attacker who only knows the email address to take over the account.
        // Direct them to use their existing login method instead.
        return res.status(400).json({ 
          error: "An account with this email already exists. Please sign in using your existing method (e.g. Google or magic link), then add a password from your account settings.",
          code: "SOCIAL_LOGIN_REQUIRED"
        });
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Generate verification token
    const verificationToken = generateToken();
    const tokenHash = await bcrypt.hash(verificationToken, 10);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create new user
    const [newUser] = await db.insert(users).values({
      email: normalizedEmail,
      passwordHash,
      firstName: firstName || null,
      lastName: lastName || null,
      emailVerified: false,
      emailVerificationToken: tokenHash,
      emailVerificationExpires: expiresAt,
      tosAcceptedAt: new Date(),
    }).returning();

    // Set session (user can use site but with limited access until verified)
    (req as any).session.userId = newUser.id;
    createWelcomeNotification(newUser.id);

    // Send verification email
    try {
      const baseUrl = process.env.REPLIT_DEV_DOMAIN 
        ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
        : (process.env.BASE_URL || 'https://washbizhub.com');
      const verificationLink = `${baseUrl}/verify-email?token=${verificationToken}&email=${encodeURIComponent(normalizedEmail)}`;
      
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #C8A661; margin: 0;">WashBizHub</h1>
            <p style="color: #666; margin-top: 5px;">The #1 Laundromat Industry Platform</p>
          </div>
          
          <h2 style="color: #333;">Welcome to WashBizHub, ${firstName || 'there'}!</h2>
          
          <p style="color: #555; font-size: 16px; line-height: 1.6;">
            Thank you for creating an account. Please verify your email address by clicking the button below.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationLink}" 
               style="background-color: #C8A661; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          
          <p style="color: #555; font-size: 14px; line-height: 1.6;">
            This link expires in 24 hours. After verification, you'll have full access to:
          </p>
          <ul style="color: #555; font-size: 14px; line-height: 1.8;">
            <li>CLEANBI location analysis</li>
            <li>ROI & valuation calculators</li>
            <li>Laundromat marketplace</li>
            <li>Community forum</li>
            <li>Educational courses</li>
          </ul>
          
          <p style="color: #888; font-size: 14px;">
            If you didn't create this account, you can safely ignore this email.
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            &copy; ${new Date().getFullYear()} WashBizHub. All rights reserved.
          </p>
        </div>
      `;
      
      await sendEmail(normalizedEmail, "Verify your WashBizHub email", emailHtml);
      console.log(`✅ Verification email sent to ${normalizedEmail}`);
    } catch (emailError: any) {
      console.error("Failed to send verification email:", emailError);
      // Don't fail registration if email fails, but log it
    }

    res.json({ 
      success: true, 
      message: "Account created! Please check your email to verify your account.",
      emailVerified: false,
      user: { 
        id: newUser.id, 
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
      }
    });
  } catch (error: unknown) {
    console.error("Registration error:", error);
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
});

// POST /api/auth/login - REMOVED: 410 Gone
// This endpoint was the sole caller for the legacy email/password login flow (login.tsx / auth.tsx).
// Those pages have been deleted. Authentication is now handled by Clerk.
router.post("/login", (_req: Request, res: Response) => {
  res.status(410).json({ error: "Gone. This authentication method has been removed. Please use Clerk sign-in." });
});

// GET /api/auth/user - Get current user (Clerk primary, session fallback)
router.get("/user", async (req: Request, res: Response) => {
  try {
    const { unifiedAuth } = await import("./services/unified-auth");
    const authResult = await unifiedAuth.authenticate(req);
    const user = authResult.authenticated ? await (async () => {
      const { db } = await import("./db");
      const { users } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      const [u] = await db.select().from(users).where(eq(users.id, authResult.user!.id)).limit(1);
      return u || null;
    })() : null;
    
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Return consistent user object
    res.json({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      profileImageUrl: user.profileImageUrl,
      isPro: user.isPro,
      isAdmin: user.isAdmin,
      subscriptionTier: user.subscriptionTier,
      role: user.role,
      hasPassword: !!user.passwordHash,
      claims: { sub: user.id, email: user.email },
      sub: user.id,
    });
  } catch (error: unknown) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Failed to get user" });
  }
});

// POST /api/auth/logout - Logout and clear session
router.post("/logout", (req: Request, res: Response) => {
  (req as any).session.destroy((err: any) => {
    if (err) {
      return res.status(500).json({ error: "Logout failed" });
    }
    res.clearCookie("connect.sid");
    res.json({ success: true });
  });
});

// ==================== MAGIC LINK AUTHENTICATION ====================

// POST /api/auth/magic-link - REMOVED: 410 Gone
// This endpoint was the sole caller for the legacy magic-link login flow (login.tsx / unified-auth.tsx).
// Those pages have been deleted. Authentication is now handled by Clerk.
router.post("/magic-link", (_req: Request, res: Response) => {
  res.status(410).json({ error: "Gone. This authentication method has been removed. Please use Clerk sign-in." });
});

// ==================== FORGOT PASSWORD ====================

// Request password reset
router.post("/forgot-password", authRateLimit(5, 60000), async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Per-email rate limit (complements the IP-keyed middleware above)
    if (!checkEmailSendRateLimit(normalizedEmail)) {
      return res.status(429).json({ error: "Too many requests. Please wait 15 minutes before trying again." });
    }

    // Find user
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

    // Always return success to prevent email enumeration
    if (!user) {
      return res.json({ 
        success: true, 
        message: "If an account exists with this email, you will receive a password reset link." 
      });
    }

    // Generate reset token
    const token = generateToken();
    const tokenHash = await bcrypt.hash(token, 10);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store reset token
    await db.update(users)
      .set({
        passwordResetToken: tokenHash,
        passwordResetExpires: expiresAt,
      })
      .where(eq(users.id, user.id));

    // Build reset URL
    const baseUrl = process.env.REPLIT_DEV_DOMAIN 
      ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
      : (process.env.BASE_URL || 'https://washbizhub.com');
    const resetLink = `${baseUrl}/forgot-password?token=${token}&email=${encodeURIComponent(normalizedEmail)}`;

    // Send email
    try {
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #C8A661; margin: 0;">WashBizHub</h1>
            <p style="color: #666; margin-top: 5px;">The #1 Laundromat Industry Platform</p>
          </div>
          
          <h2 style="color: #333;">Reset Your Password</h2>
          
          <p style="color: #555; font-size: 16px; line-height: 1.6;">
            You requested to reset your password. Click the button below to create a new password. This link expires in 1 hour.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" 
               style="background-color: #C8A661; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Reset Password
            </a>
          </div>
          
          <p style="color: #888; font-size: 14px;">
            If you didn't request this password reset, you can safely ignore this email. Your password will remain unchanged.
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            &copy; ${new Date().getFullYear()} WashBizHub. All rights reserved.
          </p>
        </div>
      `;
      
      await sendEmail(normalizedEmail, "Reset Your WashBizHub Password", emailHtml);

      res.json({ 
        success: true, 
        message: "If an account exists with this email, you will receive a password reset link." 
      });
    } catch (emailError: any) {
      console.error("Failed to send password reset email:", emailError);
      res.status(500).json({ error: emailError.message || "Failed to send email. Please try again." });
    }
  } catch (error: unknown) {
    console.error("Forgot password error:", error);
    res.status(500).json({ error: "Failed to process request. Please try again." });
  }
});

// Password complexity validation
function validatePasswordComplexity(password: string): { valid: boolean; error?: string } {
  if (password.length < 8) {
    return { valid: false, error: "Password must be at least 8 characters" };
  }
  if (password.length > 128) {
    return { valid: false, error: "Password must be less than 128 characters" };
  }
  // Check for at least one letter and one number
  if (!/[a-zA-Z]/.test(password)) {
    return { valid: false, error: "Password must contain at least one letter" };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: "Password must contain at least one number" };
  }
  return { valid: true };
}

// Reset password with token
router.post("/reset-password", async (req: Request, res: Response) => {
  try {
    const { token, email, newPassword } = req.body;

    if (!token || !email || !newPassword) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Enhanced password validation
    const passwordCheck = validatePasswordComplexity(newPassword);
    if (!passwordCheck.valid) {
      return res.status(400).json({ error: passwordCheck.error });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Find user
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

    if (!user) {
      return res.status(400).json({ error: "Invalid reset link" });
    }

    // Check if token exists and hasn't expired
    if (!user.passwordResetToken || !user.passwordResetExpires) {
      return res.status(400).json({ error: "Reset link has expired. Please request a new one." });
    }

    if (new Date() > user.passwordResetExpires) {
      return res.status(400).json({ error: "Reset link has expired. Please request a new one." });
    }

    // Verify token
    const isValid = await bcrypt.compare(token, user.passwordResetToken);
    
    if (!isValid) {
      return res.status(400).json({ error: "Invalid reset link" });
    }

    // Hash new password and clear reset token
    const passwordHash = await bcrypt.hash(newPassword, 12);

    // Clear all tokens (magic link and password reset) to invalidate prior auth attempts
    await db.update(users)
      .set({
        passwordHash,
        passwordResetToken: null,
        passwordResetExpires: null,
        emailVerificationToken: null,
        emailVerificationExpires: null,
        emailVerified: true, // Also verify email since they clicked the link
      })
      .where(eq(users.id, user.id));

    // Invalidate all existing sessions for this user so stolen sessions can't be
    // reused after a password reset (e.g. from malware, shared computers, or
    // prior XSS leaks).  Three session shapes must be covered:
    //   1. Email/OTP sessions:         sess->>'userId'
    //   2. Google OAuth (Passport):    sess->'passport'->'user'->>'id'
    //   3. Replit OIDC (Passport):     sess->'passport'->'user'->'claims'->>'sub'
    //      (Replit OIDC serializes the user object with claims.sub as the identity)
    try {
      await db.execute(sql`
        DELETE FROM sessions
        WHERE sess->>'userId' = ${user.id}
           OR sess->'passport'->'user'->>'id' = ${user.id}
           OR sess->'passport'->'user'->'claims'->>'sub' = ${user.id}
      `);
    } catch (sessionErr) {
      // Log but don't block the response — the password has already been changed.
      // The tokens are also cleared so any old magic-link or reset links are invalid.
      console.error("[auth] Failed to invalidate sessions after password reset:", sessionErr);
    }

    res.json({ 
      success: true, 
      message: "Password reset successful. You can now sign in with your new password."
    });
  } catch (error: unknown) {
    console.error("Reset password error:", error);
    res.status(500).json({ error: "Failed to reset password. Please try again." });
  }
});

// POST /api/auth/set-password - Set password for social login users (requires authentication)
// This allows Google users to add email/password as an additional login method
router.post("/set-password", async (req: Request, res: Response) => {
  try {
    // Get authenticated user — session.userId is the only path after Clerk migration
    const userId = (req as any).session?.userId || (req as any).user?.id || null;

    if (!userId) {
      return res.status(401).json({ error: "Please sign in first to set a password" });
    }

    const { newPassword, confirmPassword } = req.body;

    if (!newPassword || !confirmPassword) {
      return res.status(400).json({ error: "Password and confirmation are required" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match" });
    }

    // Validate password complexity
    const passwordCheck = validatePasswordComplexity(newPassword);
    if (!passwordCheck.valid) {
      return res.status(400).json({ error: passwordCheck.error });
    }

    // Find user
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Hash and save password
    const passwordHash = await bcrypt.hash(newPassword, 12);

    await db.update(users)
      .set({ passwordHash })
      .where(eq(users.id, user.id));

    res.json({ 
      success: true, 
      message: "Password set successfully! You can now sign in with email and password."
    });
  } catch (error: unknown) {
    console.error("Set password error:", error);
    res.status(500).json({ error: "Failed to set password. Please try again." });
  }
});

// GET /api/auth/verify-magic-link?token=xxx&email=xxx - Verify magic link token
router.get("/verify-magic-link", async (req: Request, res: Response) => {
  try {
    const { token, email } = req.query;

    if (!token || !email || typeof token !== 'string' || typeof email !== 'string') {
      return res.status(400).json({ error: "Invalid magic link" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Find user by email
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

    if (!user) {
      return res.status(400).json({ error: "Invalid magic link" });
    }

    // Check if token exists and hasn't expired
    if (!user.emailVerificationToken || !user.emailVerificationExpires) {
      return res.status(400).json({ error: "Magic link has expired. Please request a new one." });
    }

    if (new Date() > user.emailVerificationExpires) {
      return res.status(400).json({ error: "Magic link has expired. Please request a new one." });
    }

    // Verify token
    const isValid = await bcrypt.compare(token, user.emailVerificationToken);
    
    if (!isValid) {
      return res.status(400).json({ error: "Invalid magic link" });
    }

    // Clear the token (single use) and mark email as verified
    await db.update(users)
      .set({
        emailVerificationToken: null,
        emailVerificationExpires: null,
        emailVerified: true,
      })
      .where(eq(users.id, user.id));

    // Do NOT set a session from this GET endpoint.
    // GET requests are cross-site navigable (SameSite: lax sends cookies on
    // top-level navigation), so setting a session here would allow an attacker
    // to craft a magic-link for their own account and send it to a victim,
    // silently logging the victim in as the attacker (login CSRF / session swap).
    //
    // The frontend (auth-verify.tsx) already completes sign-in via the POST
    // endpoint which is protected by SameSite: lax — cross-site POST requests
    // do not carry the session cookie.  This GET handler only validates and
    // consumes the token so that the user can be confirmed on the POST step.

    res.json({ 
      success: true, 
      message: "Magic link validated. Please complete sign-in.",
      user: { 
        id: user.id, 
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      }
    });
  } catch (error: unknown) {
    console.error("Magic link verify error:", error);
    res.status(500).json({ error: "Verification failed. Please try again." });
  }
});

// POST /api/auth/verify-magic-link - Complete magic link sign-in
// This endpoint finalises authentication.  It requires both:
//   1. A valid one-time token from the email link, AND
//   2. The state nonce that was set as a SameSite=Strict cookie when the link
//      was requested.  Because the cookie is SameSite=Strict it cannot be read
//      or sent by a cross-site attacker, so forged cross-origin POST submissions
//      cannot complete sign-in as a different user (login CSRF / session swap).
router.post("/verify-magic-link", async (req: Request, res: Response) => {
  try {
    const { token, email, state } = req.body;

    if (!token || !email) {
      return res.status(400).json({ error: "Invalid magic link" });
    }

    // Validate state nonce: must match the SameSite=Strict cookie set at request time.
    // A cross-site attacker's magic link will fail here because the victim's browser
    // never received the attacker's mlstate cookie.
    const cookieState = (req as any).cookies?.mlstate;
    if (!state || !cookieState || state !== cookieState) {
      return res.status(403).json({ 
        error: "Magic link is invalid or was not requested from this browser. Please request a new magic link."
      });
    }

    // Consume the state cookie immediately (one-time use)
    res.clearCookie('mlstate', { path: '/api/auth/verify-magic-link' });

    const normalizedEmail = email.toLowerCase().trim();

    // Find user by email
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

    if (!user) {
      return res.status(400).json({ error: "Invalid magic link" });
    }

    // Check if token exists and hasn't expired
    if (!user.emailVerificationToken || !user.emailVerificationExpires) {
      return res.status(400).json({ error: "Magic link has expired. Please request a new one." });
    }

    if (new Date() > user.emailVerificationExpires) {
      return res.status(400).json({ error: "Magic link has expired. Please request a new one." });
    }

    // Verify token
    const isValid = await bcrypt.compare(token, user.emailVerificationToken);
    
    if (!isValid) {
      return res.status(400).json({ error: "Invalid magic link" });
    }

    // Clear the token (single use) and mark email as verified
    await db.update(users)
      .set({
        emailVerificationToken: null,
        emailVerificationExpires: null,
        emailVerified: true,
      })
      .where(eq(users.id, user.id));

    // Token and state both validated — safe to establish authenticated session
    (req as any).session.userId = user.id;

    res.json({ 
      success: true, 
      message: "Successfully signed in!",
      user: { 
        id: user.id, 
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      }
    });
  } catch (error: unknown) {
    console.error("Magic link verify error:", error);
    res.status(500).json({ error: "Verification failed. Please try again." });
  }
});

// ==================== EMAIL VERIFICATION ====================

// GET /api/auth/verify-email?token=xxx&email=xxx - Verify email address
router.get("/verify-email", async (req: Request, res: Response) => {
  try {
    const { token, email } = req.query;

    if (!token || !email || typeof token !== 'string' || typeof email !== 'string') {
      return res.status(400).json({ error: "Invalid verification link" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Find user by email
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

    if (!user) {
      return res.status(400).json({ error: "Invalid verification link" });
    }

    if (user.emailVerified) {
      return res.json({ 
        success: true, 
        message: "Email already verified! You can sign in.",
        alreadyVerified: true
      });
    }

    // Check if token exists and hasn't expired
    if (!user.emailVerificationToken || !user.emailVerificationExpires) {
      return res.status(400).json({ error: "Verification link has expired. Please request a new one." });
    }

    if (new Date() > user.emailVerificationExpires) {
      return res.status(400).json({ error: "Verification link has expired. Please request a new one." });
    }

    // Verify token
    const isValid = await bcrypt.compare(token, user.emailVerificationToken);
    
    if (!isValid) {
      return res.status(400).json({ error: "Invalid verification link" });
    }

    // Mark email as verified and clear token
    await db.update(users)
      .set({
        emailVerificationToken: null,
        emailVerificationExpires: null,
        emailVerified: true,
      })
      .where(eq(users.id, user.id));

    // Do NOT set a session from this GET endpoint.
    // GET requests are cross-site navigable (SameSite: lax sends cookies on
    // top-level navigation), so assigning a session here would allow an attacker
    // to craft a verification link for their own account and send it to a victim,
    // silently logging the victim into the attacker's account (login CSRF).
    //
    // Email verification only needs to mark the address as verified.  The user
    // signs in independently via the POST-based auth endpoints which are not
    // reachable by cross-origin navigation under SameSite: lax.

    // Send welcome email for FREE tier users (async, don't block response)
    if (user.email) {
      sendFreeWelcomeEmail({
        email: user.email,
        firstName: user.firstName || undefined,
      }).catch(err => console.error("Failed to send welcome email:", err));
    }

    res.json({ 
      success: true, 
      message: "Email verified successfully! Welcome to WashBizHub.",
      user: { 
        id: user.id, 
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified: true,
      }
    });
  } catch (error: unknown) {
    console.error("Email verification error:", error);
    res.status(500).json({ error: "Verification failed. Please try again." });
  }
});

// POST /api/auth/verify-email - Verify email address (legacy POST support)
router.post("/verify-email", async (req: Request, res: Response) => {
  try {
    const { token, email } = req.body;

    if (!token || !email) {
      return res.status(400).json({ error: "Invalid verification link" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Find user by email
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

    if (!user) {
      return res.status(400).json({ error: "Invalid verification link" });
    }

    if (user.emailVerified) {
      return res.json({ 
        success: true, 
        message: "Email already verified! You can sign in.",
        alreadyVerified: true
      });
    }

    // Check if token exists and hasn't expired
    if (!user.emailVerificationToken || !user.emailVerificationExpires) {
      return res.status(400).json({ error: "Verification link has expired. Please request a new one." });
    }

    if (new Date() > user.emailVerificationExpires) {
      return res.status(400).json({ error: "Verification link has expired. Please request a new one." });
    }

    // Verify token
    const isValid = await bcrypt.compare(token, user.emailVerificationToken);
    
    if (!isValid) {
      return res.status(400).json({ error: "Invalid verification link" });
    }

    // Mark email as verified and clear token
    await db.update(users)
      .set({
        emailVerificationToken: null,
        emailVerificationExpires: null,
        emailVerified: true,
      })
      .where(eq(users.id, user.id));

    // Do NOT set a session here.  Email verification only confirms the address;
    // it is not an authentication step.  Creating a session from a token-bearing
    // endpoint allows an attacker to craft a link for their own account and
    // trick the victim into visiting it, swapping the session.
    // The user must sign in via a proper authenticated flow after verification.

    // Send welcome email for FREE tier users (async, don't block response)
    if (user.email) {
      sendFreeWelcomeEmail({
        email: user.email,
        firstName: user.firstName || undefined,
      }).catch(err => console.error("Failed to send welcome email:", err));
    }

    res.json({ 
      success: true, 
      message: "Email verified successfully! You can now sign in to WashBizHub.",
      user: { 
        id: user.id, 
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified: true,
      }
    });
  } catch (error: unknown) {
    console.error("Email verification error:", error);
    res.status(500).json({ error: "Verification failed. Please try again." });
  }
});

// POST /api/auth/send-verification - Send/resend verification email
router.post("/send-verification", authRateLimit(5, 60000), async (req: Request, res: Response) => {
  try {
    const userId = (req as any).session?.userId;
    const { email } = req.body;
    
    let userEmail = email;
    
    // If user is logged in, get their email
    if (userId) {
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (user) {
        if (user.emailVerified) {
          return res.json({ success: true, message: "Email already verified!" });
        }
        userEmail = user.email;
      }
    }

    if (!userEmail) {
      return res.status(400).json({ error: "Email is required" });
    }

    const normalizedEmail = userEmail.toLowerCase().trim();

    // Per-email rate limit (complements the IP-keyed middleware above)
    if (!checkEmailSendRateLimit(normalizedEmail)) {
      return res.status(429).json({ error: "Too many requests. Please wait 15 minutes before trying again." });
    }

    // Find user
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

    if (!user) {
      // Don't reveal if email exists
      return res.json({ success: true, message: "If this email exists, a verification link will be sent." });
    }

    if (user.emailVerified) {
      return res.json({ success: true, message: "Email already verified!" });
    }

    // Generate new verification token
    const verificationToken = generateToken();
    const tokenHash = await bcrypt.hash(verificationToken, 10);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await db.update(users)
      .set({
        emailVerificationToken: tokenHash,
        emailVerificationExpires: expiresAt,
      })
      .where(eq(users.id, user.id));

    // Send verification email
    const baseUrl = process.env.REPLIT_DEV_DOMAIN 
      ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
      : (process.env.BASE_URL || 'https://washbizhub.com');
    const verificationLink = `${baseUrl}/verify-email?token=${verificationToken}&email=${encodeURIComponent(normalizedEmail)}`;
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #C8A661; margin: 0;">WashBizHub</h1>
          <p style="color: #666; margin-top: 5px;">The #1 Laundromat Industry Platform</p>
        </div>
        
        <h2 style="color: #333;">Verify Your Email Address</h2>
        
        <p style="color: #555; font-size: 16px; line-height: 1.6;">
          Click the button below to verify your email address and unlock full access to WashBizHub.
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verificationLink}" 
             style="background-color: #C8A661; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
            Verify Email Address
          </a>
        </div>
        
        <p style="color: #888; font-size: 14px;">
          This link expires in 24 hours. If you didn't request this, you can safely ignore this email.
        </p>
        
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
        
        <p style="color: #999; font-size: 12px; text-align: center;">
          &copy; ${new Date().getFullYear()} WashBizHub. All rights reserved.
        </p>
      </div>
    `;
    
    await sendEmail(normalizedEmail, "Verify your WashBizHub email", emailHtml);

    res.json({ 
      success: true, 
      message: "Verification email sent! Please check your inbox." 
    });
  } catch (error: unknown) {
    console.error("Resend verification error:", error);
    res.status(500).json({ error: "Failed to send verification email. Please try again." });
  }
});

// ==================== GOOGLE ONE-TAP / ID TOKEN AUTH ====================

// POST /api/auth/google/token - Verify Google ID token from frontend (One-Tap, @react-oauth/google)
router.post("/google/token", loginCsrfGuard, async (req: Request, res: Response) => {
  try {
    const { credential } = req.body;
    
    if (!credential) {
      return res.status(400).json({ error: "Google credential token required" });
    }
    
    const { OAuth2Client } = await import("google-auth-library");
    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return res.status(400).json({ error: "Invalid Google token" });
    }

    // Require Google to have verified the email address.  Unverified emails can
    // be spoofed by an attacker who registers the same address with a different
    // Google account, so we must reject them before any account lookup.
    if (!payload.email_verified) {
      return res.status(403).json({ error: "Google account email is not verified" });
    }
    
    const { sub: googleId, email, given_name: firstName, family_name: lastName, picture: profileImageUrl } = payload;
    const normalizedEmail = email.toLowerCase();
    
    // Check if user exists
    let existingUser = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    
    let userId: string;
    let isNewUser = false;
    
    if (existingUser.length > 0) {
      userId = existingUser[0].id;

      // If this account already has a Google identity bound, the presented
      // Google subject (sub) MUST match.  A different sub for the same email
      // means a different Google account — reject to prevent account takeover.
      if (existingUser[0].googleId && existingUser[0].googleId !== googleId) {
        console.warn(`[auth] Google One-Tap: googleId mismatch for ${normalizedEmail} — stored=${existingUser[0].googleId} presented=${googleId}`);
        return res.status(403).json({ error: "Google account does not match the identity linked to this account" });
      }
      
      // Backfill googleId only when the slot is still empty (first Google sign-in
      // for an account originally created with email/password or OTP).
      if (!existingUser[0].googleId) {
        await db.update(users)
          .set({ 
            googleId,
            profileImageUrl: existingUser[0].profileImageUrl || profileImageUrl,
            emailVerified: true,
          })
          .where(eq(users.id, userId));
      }
    } else {
      // Create new user
      userId = googleId!;
      isNewUser = true;

      // Active TOS acceptance — Google One-Tap doesn't surface our checkbox,
      // so we read the same `tos_accept_pending` cookie the AuthModal sets
      // before launching Google. If the cookie isn't present we still create
      // the account (Google itself shows our app's TOS at consent) but leave
      // the column null so first-login can prompt re-acceptance in the UI.
      const cookieHeader = req.headers.cookie || "";
      const tosCookiePresent = /(?:^|;\s*)tos_accept_pending=1(?:;|$)/.test(cookieHeader);

      await db.insert(users).values({
        id: userId,
        email: normalizedEmail,
        firstName: firstName || "",
        lastName: lastName || "",
        profileImageUrl,
        googleId,
        emailVerified: true,
        subscriptionTier: "free",
        ...(tosCookiePresent ? { tosAcceptedAt: new Date() } : {}),
      });
      
      // Send welcome email for new users
      try {
        await sendFreeWelcomeEmail({ email: normalizedEmail, firstName: firstName || undefined });
      } catch (e) {
        console.error("Failed to send welcome email:", e);
      }
    }
    
    // Set session
    const sessionUser = {
      id: userId,
      sub: userId,
      email: normalizedEmail,
      claims: {
        sub: userId,
        email: normalizedEmail,
        first_name: firstName,
        last_name: lastName,
        exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
      },
      expires_at: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
    };
    
    // Set session — use session.userId (same pattern as magic-link / signup).
    // Passport req.login() is not available after the Clerk migration removed
    // passport middleware from index.ts.
    (req as any).session.userId = userId;

    res.json({
      success: true,
      user: {
        id: userId,
        email: normalizedEmail,
        firstName,
        lastName,
        profileImageUrl,
      },
      isNewUser,
    });
  } catch (error: unknown) {
    console.error("Google token verification error:", error);
    res.status(401).json({ error: "Invalid Google token" });
  }
});

export default router;
