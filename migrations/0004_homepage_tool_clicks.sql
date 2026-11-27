-- Task #19 (May 2026): mirror `tool_bucket_click` GA4 events to our own DB
-- so /admin/homepage-analytics works without GA4 setup and gets sub-minute
-- freshness. Written as raw SQL (matches the 0002 pattern) because
-- drizzle-kit push prompts for an unrelated table-rename in non-TTY shells.

CREATE TABLE IF NOT EXISTS "homepage_tool_clicks" (
  "id" SERIAL PRIMARY KEY,
  "bucket" VARCHAR(32) NOT NULL,
  "label" VARCHAR(128) NOT NULL,
  "user_id" VARCHAR,
  "created_at" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS "htc_bucket_created_idx" ON "homepage_tool_clicks" ("bucket", "created_at");
CREATE INDEX IF NOT EXISTS "htc_created_idx" ON "homepage_tool_clicks" ("created_at");
