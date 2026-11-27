/**
 * Grant a user the "contributor" role so they can publish blog posts
 * without full admin access.
 *
 * Usage (run against PRODUCTION via Replit Shell with prod DATABASE_URL):
 *   npx tsx scripts/grant-contributor.ts --email larry@example.com
 *   npx tsx scripts/grant-contributor.ts --email larry@example.com --revoke
 *
 * The user must have already signed in at least once (so their row exists).
 */
import { db } from "../server/db";
import { users } from "../shared/schema";
import { eq, sql } from "drizzle-orm";

async function main() {
  const args = process.argv.slice(2);
  const emailIdx = args.indexOf("--email");
  if (emailIdx === -1 || !args[emailIdx + 1]) {
    console.error("Usage: npx tsx scripts/grant-contributor.ts --email <email> [--revoke]");
    process.exit(1);
  }
  const email = args[emailIdx + 1].trim().toLowerCase();
  const revoke = args.includes("--revoke");
  const newRole = revoke ? null : "contributor";

  const [existing] = await db
    .select({ id: users.id, email: users.email, role: users.role, isAdmin: users.isAdmin })
    .from(users)
    .where(sql`lower(${users.email}) = ${email}`)
    .limit(1);

  if (!existing) {
    console.error(`No user found with email ${email}.`);
    console.error("They must sign in at least once before you can grant the role.");
    process.exit(2);
  }

  console.log(`Found user: ${existing.email} (id=${existing.id}, current role=${existing.role}, isAdmin=${existing.isAdmin})`);
  console.log(`${revoke ? "Revoking" : "Granting"} contributor role...`);

  await db.update(users).set({ role: newRole as any }).where(eq(users.id, existing.id));

  console.log(`Done. ${email} now has role=${newRole ?? "(cleared)"}.`);
  console.log(revoke
    ? "They can no longer publish blog posts."
    : "They can now sign in and access /admin/blog to write and publish posts (no payment/settings/admin access).");
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed:", err);
  process.exit(1);
});
