CREATE TABLE "hood_subscriptions" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"zip" varchar(5) NOT NULL,
	"unsub_token" varchar(64) NOT NULL,
	"source" varchar(64) DEFAULT 'hood-page',
	"confirmed" boolean DEFAULT true NOT NULL,
	"last_sent_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "place_snapshots" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"place_id" varchar(255) NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"vicinity" text,
	"zip" varchar(10),
	"city" varchar(120),
	"state" varchar(4),
	"lat" numeric(10, 7),
	"lng" numeric(10, 7),
	"google_rating" numeric(2, 1),
	"review_count" integer,
	"price_level" integer,
	"business_status" varchar(32) DEFAULT 'OPERATIONAL',
	"phone" varchar(32),
	"website" text,
	"hours_json" jsonb,
	"open_now" boolean,
	"photo_ref" text,
	"types" jsonb,
	"first_seen" timestamp DEFAULT now() NOT NULL,
	"last_checked" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "video_testimonial_offers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(255) NOT NULL,
	"phone" varchar(32),
	"city_state" varchar(120),
	"address_to_score" text NOT NULL,
	"stores_owned" integer DEFAULT 0,
	"source" varchar(64) DEFAULT 'fb-group' NOT NULL,
	"notes" text,
	"promo_code" varchar(64),
	"status" varchar(24) DEFAULT 'pending' NOT NULL,
	"report_url" text,
	"report_token" varchar(64),
	"report_status" varchar(24) DEFAULT 'queued',
	"report_error" text,
	"report_ready_at" timestamp,
	"video_url" text,
	"upload_token" varchar(64),
	"ip_hash" varchar(64),
	"fulfilled_at" timestamp,
	"video_received_at" timestamp,
	"promoted_testimonial_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cleanbi_testimonials" ADD COLUMN "video_url" text;--> statement-breakpoint
ALTER TABLE "video_testimonial_offers" ADD CONSTRAINT "video_testimonial_offers_promoted_testimonial_id_cleanbi_testimonials_id_fk" FOREIGN KEY ("promoted_testimonial_id") REFERENCES "public"."cleanbi_testimonials"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "hood_subs_email_zip_idx" ON "hood_subscriptions" USING btree ("email","zip");--> statement-breakpoint
CREATE INDEX "hood_subs_zip_idx" ON "hood_subscriptions" USING btree ("zip");--> statement-breakpoint
CREATE UNIQUE INDEX "hood_subs_unsub_idx" ON "hood_subscriptions" USING btree ("unsub_token");--> statement-breakpoint
CREATE UNIQUE INDEX "place_snapshots_place_id_idx" ON "place_snapshots" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX "place_snapshots_zip_idx" ON "place_snapshots" USING btree ("zip");--> statement-breakpoint
CREATE INDEX "place_snapshots_status_idx" ON "place_snapshots" USING btree ("business_status");--> statement-breakpoint
CREATE INDEX "video_testimonial_offers_status_idx" ON "video_testimonial_offers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "video_testimonial_offers_email_idx" ON "video_testimonial_offers" USING btree ("email");--> statement-breakpoint
CREATE INDEX "video_testimonial_offers_created_idx" ON "video_testimonial_offers" USING btree ("created_at");