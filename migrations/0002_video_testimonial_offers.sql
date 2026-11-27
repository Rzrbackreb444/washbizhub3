-- Trust scaffolding (May 2026): "free CLEANBI grade in exchange for a 60s video"
-- Adds video_testimonial_offers table + video_url column on cleanbi_testimonials.
-- This file mirrors the raw SQL applied in dev so production environments have
-- a deterministic migration path. drizzle-kit push is unusable here because of
-- an interactive column-rename prompt that fails in non-TTY environments.

CREATE TABLE IF NOT EXISTS "video_testimonial_offers" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(120) NOT NULL,
  "email" VARCHAR(255) NOT NULL,
  "phone" VARCHAR(32),
  "city_state" VARCHAR(120),
  "address_to_score" TEXT NOT NULL,
  "stores_owned" INTEGER DEFAULT 0,
  "source" VARCHAR(64) DEFAULT 'fb-group' NOT NULL,
  "notes" TEXT,
  "promo_code" VARCHAR(64),
  "status" VARCHAR(24) DEFAULT 'pending' NOT NULL,
  "report_url" TEXT,
  "video_url" TEXT,
  "ip_hash" VARCHAR(64),
  "fulfilled_at" TIMESTAMP,
  "video_received_at" TIMESTAMP,
  "promoted_testimonial_id" INTEGER REFERENCES "cleanbi_testimonials"("id"),
  "created_at" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS "video_testimonial_offers_status_idx" ON "video_testimonial_offers"("status");
CREATE INDEX IF NOT EXISTS "video_testimonial_offers_email_idx" ON "video_testimonial_offers"("email");
CREATE INDEX IF NOT EXISTS "video_testimonial_offers_created_idx" ON "video_testimonial_offers"("created_at");
CREATE INDEX IF NOT EXISTS "video_testimonial_offers_promo_idx" ON "video_testimonial_offers"("promo_code");

ALTER TABLE "cleanbi_testimonials" ADD COLUMN IF NOT EXISTS "video_url" TEXT;
