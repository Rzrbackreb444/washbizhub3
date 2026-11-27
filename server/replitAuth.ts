// Session configuration for WashBizHub.
// All authentication is handled by Clerk (see server/index.ts for Clerk middleware).
// This file is kept solely for getSession(), which sets up the express-session
// store used by server/index.ts before Clerk middleware is mounted.

import session from "express-session";
import connectPg from "connect-pg-simple";

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  const isProductionDeployment = process.env.REPLIT_DEPLOYMENT === '1';
  // CRITICAL: Different cookie names for dev vs prod to prevent session conflicts
  const sessionName = isProductionDeployment ? 'wbh.prod.sid' : 'wbh.dev.sid';
  console.log(`🔐 Session config: ${sessionName} (production: ${isProductionDeployment})`);
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    name: sessionName,
    cookie: {
      httpOnly: true,
      secure: isProductionDeployment,
      sameSite: 'lax',
      maxAge: sessionTtl,
      ...(isProductionDeployment && { domain: '.washbizhub.com' }),
    },
  });
}
