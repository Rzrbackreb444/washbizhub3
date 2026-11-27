// Wire-format type for /api/credits/balance — must mirror
// server/lib/credits.ts UnifiedBalanceResponse exactly. Single source of
// truth so every consumer (MegaMenu, dashboard, paywalls, Blog Factory,
// machine scanner, credit success) reads the same shape and field names.
export interface CreditBalance {
  total: number;
  breakdown: { report: number; api: number; aiMessages: number };
  aiMessagesPerMonth: number;
  proUnlimited: boolean;
  tier: string;
  isAuthenticated: true;
  // Back-compat aliases — `credits` === `total`. New code should read
  // `total` (or `breakdown.report` for the report-pool subtotal). These
  // fields exist so we can migrate UI in waves without breaking shipped UI.
  credits: number;
  apiCredits: number;
  reportCredits: number;
  // Auto-claim side-effect summary, only present on /api/credits/balance
  // (not on raw buildUnifiedBalance calls).
  claimed?: number;
  claimedReports?: number;
}
