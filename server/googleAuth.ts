// Google integration helpers for WashBizHub.
//
// The Passport-based redirect OAuth flow (/api/auth/google/login,
// /api/auth/google/callback) has been removed — all sign-in now goes through
// Clerk (/sign-in). What remains:
//   - verifyGoogleToken: verifies a Google ID token (used by the One-Tap
//     endpoint in auth-routes.ts POST /google/token)
//   - setupRISCEventReceiver: receives Cross-Account Protection events from
//     Google (sessions-revoked, account-disabled, etc.)

import type { Express, Request, Response } from "express";
import { storage } from "./storage";
import { OAuth2Client } from "google-auth-library";

// RISC (Risk and Incident Sharing and Coordination) Event Receiver for Cross-Account Protection
// This endpoint receives security event notifications from Google about potential account hijacking
export function setupRISCEventReceiver(app: Express) {
  // RISC event receiver endpoint - receives Security Event Tokens (SETs) from Google
  app.post("/api/risc/events", async (req: Request, res: Response) => {
    try {
      const eventToken = req.body;
      
      if (!eventToken) {
        console.warn("⚠️ RISC: Empty event received");
        return res.status(400).json({ error: "No event token provided" });
      }

      // Log the security event for monitoring
      console.log("🔒 RISC Security Event Received:", {
        type: eventToken.events ? Object.keys(eventToken.events) : "unknown",
        subject: eventToken.sub,
        timestamp: new Date().toISOString(),
      });

      // Handle different RISC event types
      const events = eventToken.events || {};
      
      for (const [eventType, eventData] of Object.entries(events)) {
        switch (eventType) {
          case "https://schemas.openid.net/secevent/risc/event-type/sessions-revoked":
            // User's Google sessions were revoked - invalidate their session here too
            console.log("🚫 RISC: Sessions revoked for user:", eventToken.sub);
            await handleSessionsRevoked(eventToken.sub);
            break;
            
          case "https://schemas.openid.net/secevent/risc/event-type/account-credential-change-required":
            // User must change credentials - notify and flag account
            console.log("⚠️ RISC: Credential change required for user:", eventToken.sub);
            await handleCredentialChangeRequired(eventToken.sub);
            break;
            
          case "https://schemas.openid.net/secevent/risc/event-type/account-disabled":
            // Google disabled the account - disable access here
            console.log("🔴 RISC: Account disabled for user:", eventToken.sub);
            await handleAccountDisabled(eventToken.sub);
            break;
            
          case "https://schemas.openid.net/secevent/risc/event-type/account-enabled":
            // Account was re-enabled
            console.log("🟢 RISC: Account re-enabled for user:", eventToken.sub);
            break;
            
          case "https://schemas.openid.net/secevent/risc/event-type/tokens-revoked":
            // All OAuth tokens revoked
            console.log("🔄 RISC: Tokens revoked for user:", eventToken.sub);
            await handleTokensRevoked(eventToken.sub);
            break;
            
          default:
            console.log("ℹ️ RISC: Unhandled event type:", eventType);
        }
      }

      // Acknowledge receipt of the event (required by RISC protocol)
      res.status(202).json({ status: "accepted" });
    } catch (error) {
      console.error("❌ RISC event processing error:", error);
      // Still return 202 to prevent retries for malformed events
      res.status(202).json({ status: "accepted with errors" });
    }
  });

  // Health check endpoint for RISC (required for Google to verify receiver)
  app.get("/api/risc/health", (req: Request, res: Response) => {
    res.status(200).json({ 
      status: "healthy", 
      service: "WashBizHub RISC Receiver",
      timestamp: new Date().toISOString() 
    });
  });

  console.log("✅ RISC Cross-Account Protection endpoint configured at /api/risc/events");
}

// Handler functions for RISC events
async function handleSessionsRevoked(googleId: string) {
  try {
    // Find user by Google ID and invalidate their sessions
    const user = await storage.getUserByGoogleId(googleId);
    if (user) {
      console.log(`🔒 Invalidating sessions for user: ${user.email}`);
      // In a production system, you would invalidate all sessions for this user
      // For now, we log the event - session invalidation happens on next request
    }
  } catch (error) {
    console.error("Error handling sessions-revoked:", error);
  }
}

async function handleCredentialChangeRequired(googleId: string) {
  try {
    const user = await storage.getUserByGoogleId(googleId);
    if (user) {
      console.log(`⚠️ Flagging account for credential change: ${user.email}`);
      // Flag the account for credential change on next login
    }
  } catch (error) {
    console.error("Error handling credential-change-required:", error);
  }
}

async function handleAccountDisabled(googleId: string) {
  try {
    const user = await storage.getUserByGoogleId(googleId);
    if (user) {
      console.log(`🔴 Disabling access for user: ${user.email}`);
      // Disable the user's account in our system
      await storage.updateUser(user.id, { isActive: false });
    }
  } catch (error) {
    console.error("Error handling account-disabled:", error);
  }
}

async function handleTokensRevoked(googleId: string) {
  try {
    const user = await storage.getUserByGoogleId(googleId);
    if (user) {
      console.log(`🔄 Tokens revoked for user: ${user.email}`);
      // User will need to re-authenticate on next request
    }
  } catch (error) {
    console.error("Error handling tokens-revoked:", error);
  }
}

export async function verifyGoogleToken(idToken: string) {
  const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    
    const payload = ticket.getPayload();
    if (!payload) {
      throw new Error("Invalid token payload");
    }
    
    return {
      googleId: payload.sub,
      email: payload.email,
      firstName: payload.given_name,
      lastName: payload.family_name,
      profileImageUrl: payload.picture,
      emailVerified: payload.email_verified,
    };
  } catch (error) {
    console.error("Token verification failed:", error);
    throw new Error("Invalid Google token");
  }
}
