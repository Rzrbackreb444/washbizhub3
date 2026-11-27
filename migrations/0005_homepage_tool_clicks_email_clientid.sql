-- Task #28 (May 2026): credit anonymous homepage tool-card clicks when the
-- same visitor later submits a lead form. Adds nullable `email` and
-- `client_id` columns + matching (col, created_at) indexes used by the
-- conversion query and backfill helper in server/routes/homepage-analytics.ts.
-- Written as raw SQL (matches the 0004 pattern) because drizzle-kit push
-- prompts for an unrelated rename in non-TTY shells.

ALTER TABLE "homepage_tool_clicks" ADD COLUMN IF NOT EXISTS "email" VARCHAR(255);
ALTER TABLE "homepage_tool_clicks" ADD COLUMN IF NOT EXISTS "client_id" VARCHAR(64);

CREATE INDEX IF NOT EXISTS "htc_email_created_idx" ON "homepage_tool_clicks" ("email", "created_at");
CREATE INDEX IF NOT EXISTS "htc_client_created_idx" ON "homepage_tool_clicks" ("client_id", "created_at");
