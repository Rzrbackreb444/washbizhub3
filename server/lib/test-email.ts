/**
 * Centralized detector for synthetic / smoke-test / internal-QA emails.
 *
 * Used to flag rows so they don't contaminate revenue and conversion
 * dashboards. Match list is conservative — production user emails should
 * never accidentally match.
 *
 * Sources of test traffic in this codebase:
 *  - scripts/smoke-test-templates.ts and other scripts/smoke-test-*.ts
 *  - manual QA via the admin-heal-stripe + heal-stripe-session endpoints
 *  - past one-off audits seeded under audit@washbizhub.com
 */

const TEST_EMAIL_PATTERNS: RegExp[] = [
  /^t@e\.com$/i,
  /@example\.com$/i,
  /(^|[+.\-_])smoke([+.\-_]|@)/i,
  /(^|[+.\-_])test([+.\-_]|@)/i,
  /^smoketest@/i,
  /^audit@washbizhub\.com$/i,
];

export function isTestEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const trimmed = email.trim();
  if (!trimmed) return false;
  return TEST_EMAIL_PATTERNS.some((re) => re.test(trimmed));
}

/**
 * SQL fragment matching the same patterns server-side. Keep in sync with
 * TEST_EMAIL_PATTERNS above. Used by the is_test backfill query.
 */
export const TEST_EMAIL_SQL_PREDICATE = `(
  lower(email) = 't@e.com'
  OR lower(email) LIKE '%@example.com'
  OR lower(email) ~ '(^|[+.\\-_])(smoke|test)([+.\\-_]|@)'
  OR lower(email) LIKE 'smoketest@%'
  OR lower(email) = 'audit@washbizhub.com'
)`;
