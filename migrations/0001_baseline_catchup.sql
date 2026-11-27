CREATE TABLE "admin_outreach_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"sender_user_id" varchar,
	"recipient_email" text NOT NULL,
	"recipient_name" text,
	"angle" varchar(64),
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"status" varchar(32) DEFAULT 'sent' NOT NULL,
	"resend_message_id" text,
	"error_message" text,
	"sent_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blog_post_embeddings" (
	"post_id" varchar PRIMARY KEY NOT NULL,
	"embedding" jsonb NOT NULL,
	"model" varchar(64) NOT NULL,
	"content_hash" varchar(64),
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cleanbi_addon_purchases" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar,
	"email" varchar,
	"address" text NOT NULL,
	"addon_type" varchar(24) NOT NULL,
	"stripe_session_id" varchar,
	"stripe_payment_intent_id" varchar,
	"amount_cents" integer NOT NULL,
	"status" varchar(20) DEFAULT 'pending',
	"access_token" varchar,
	"purchased_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cleanbi_addon_purchases_stripe_session_id_unique" UNIQUE("stripe_session_id"),
	CONSTRAINT "cleanbi_addon_purchases_access_token_unique" UNIQUE("access_token")
);
--> statement-breakpoint
CREATE TABLE "cleanbi_public_shares" (
	"id" serial PRIMARY KEY NOT NULL,
	"share_slug" varchar(16) NOT NULL,
	"owner_id" varchar,
	"address" text NOT NULL,
	"score" integer NOT NULL,
	"grade" varchar(16) NOT NULL,
	"opportunity_level" varchar(64),
	"snapshot" jsonb NOT NULL,
	"view_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cleanbi_public_shares_share_slug_unique" UNIQUE("share_slug")
);
--> statement-breakpoint
CREATE TABLE "cleanbi_testimonials" (
	"id" serial PRIMARY KEY NOT NULL,
	"display_name" varchar(64) NOT NULL,
	"city_state" varchar(64),
	"rating" integer NOT NULL,
	"quote" text NOT NULL,
	"grade_received" varchar(16),
	"email" varchar(255),
	"user_id" varchar,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"verified_purchase" boolean DEFAULT false NOT NULL,
	"ip_hash" varchar(64),
	"approved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crawler_grid_cells" (
	"id" serial PRIMARY KEY NOT NULL,
	"lat" numeric NOT NULL,
	"lng" numeric NOT NULL,
	"radius_meters" integer DEFAULT 5000,
	"state" varchar,
	"region" varchar,
	"last_crawled_at" timestamp,
	"results_found" integer DEFAULT 0,
	"crawl_count" integer DEFAULT 0,
	"status" varchar DEFAULT 'pending',
	"created_at" timestamp DEFAULT now(),
	"priority" integer DEFAULT 1
);
--> statement-breakpoint
CREATE TABLE "cwv_samples" (
	"id" serial PRIMARY KEY NOT NULL,
	"path" varchar(512) NOT NULL,
	"metric" varchar(16) NOT NULL,
	"value" double precision NOT NULL,
	"rating" varchar(16),
	"navigation_type" varchar(32),
	"ts" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "doctrine_podcast_episodes" (
	"id" serial PRIMARY KEY NOT NULL,
	"chapter_id" varchar(64) NOT NULL,
	"storage_path" text NOT NULL,
	"duration_sec" integer,
	"voice" varchar(64),
	"status" varchar(32) DEFAULT 'ready' NOT NULL,
	"script_hash" varchar(64),
	"generated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "doctrine_podcast_episodes_chapter_id_unique" UNIQUE("chapter_id")
);
--> statement-breakpoint
CREATE TABLE "not_found_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"path" varchar(1024) NOT NULL,
	"referrer" varchar(1024),
	"user_agent" varchar(512),
	"hits" integer DEFAULT 1 NOT NULL,
	"first_seen" timestamp DEFAULT now() NOT NULL,
	"last_seen" timestamp DEFAULT now() NOT NULL,
	"resolved" boolean DEFAULT false NOT NULL,
	CONSTRAINT "not_found_log_path_unique" UNIQUE("path")
);
--> statement-breakpoint
CREATE TABLE "report_credit_purchases" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar,
	"email" varchar NOT NULL,
	"pack_type" varchar(30) NOT NULL,
	"credits_added" integer NOT NULL,
	"amount_cents" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'usd',
	"stripe_session_id" varchar,
	"stripe_payment_intent_id" varchar,
	"stripe_customer_id" varchar,
	"status" varchar(20) DEFAULT 'pending',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	CONSTRAINT "report_credit_purchases_stripe_session_id_unique" UNIQUE("stripe_session_id")
);
--> statement-breakpoint
CREATE TABLE "report_credit_usage" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar,
	"email" varchar NOT NULL,
	"tool_type" varchar(50) NOT NULL,
	"tool_context" jsonb,
	"credits_used" integer DEFAULT 1 NOT NULL,
	"balance_after" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sba_lender_pack_purchases" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar,
	"email" varchar,
	"address" text,
	"stripe_session_id" varchar,
	"stripe_payment_intent_id" varchar,
	"amount_cents" integer DEFAULT 9900 NOT NULL,
	"status" varchar(20) DEFAULT 'pending',
	"access_token" varchar,
	"report_data" jsonb,
	"purchased_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "sba_lender_pack_purchases_stripe_session_id_unique" UNIQUE("stripe_session_id"),
	CONSTRAINT "sba_lender_pack_purchases_access_token_unique" UNIQUE("access_token")
);
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "featured_image_alt" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "report_credits" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "admin_outreach_log" ADD CONSTRAINT "admin_outreach_log_sender_user_id_users_id_fk" FOREIGN KEY ("sender_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cleanbi_addon_purchases" ADD CONSTRAINT "cleanbi_addon_purchases_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cleanbi_public_shares" ADD CONSTRAINT "cleanbi_public_shares_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cleanbi_testimonials" ADD CONSTRAINT "cleanbi_testimonials_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_credit_purchases" ADD CONSTRAINT "report_credit_purchases_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_credit_usage" ADD CONSTRAINT "report_credit_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sba_lender_pack_purchases" ADD CONSTRAINT "sba_lender_pack_purchases_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_outreach_recipient_idx" ON "admin_outreach_log" USING btree ("recipient_email");--> statement-breakpoint
CREATE INDEX "admin_outreach_sender_idx" ON "admin_outreach_log" USING btree ("sender_user_id");--> statement-breakpoint
CREATE INDEX "cleanbi_addon_email_idx" ON "cleanbi_addon_purchases" USING btree ("email");--> statement-breakpoint
CREATE INDEX "cleanbi_addon_session_idx" ON "cleanbi_addon_purchases" USING btree ("stripe_session_id");--> statement-breakpoint
CREATE INDEX "cleanbi_addon_token_idx" ON "cleanbi_addon_purchases" USING btree ("access_token");--> statement-breakpoint
CREATE INDEX "cleanbi_addon_type_idx" ON "cleanbi_addon_purchases" USING btree ("addon_type");--> statement-breakpoint
CREATE INDEX "cleanbi_shares_slug_idx" ON "cleanbi_public_shares" USING btree ("share_slug");--> statement-breakpoint
CREATE INDEX "cleanbi_shares_owner_idx" ON "cleanbi_public_shares" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "cleanbi_testimonials_status_idx" ON "cleanbi_testimonials" USING btree ("status");--> statement-breakpoint
CREATE INDEX "cleanbi_testimonials_rating_idx" ON "cleanbi_testimonials" USING btree ("rating");--> statement-breakpoint
CREATE INDEX "cleanbi_testimonials_email_idx" ON "cleanbi_testimonials" USING btree ("email");--> statement-breakpoint
CREATE INDEX "cwv_samples_path_idx" ON "cwv_samples" USING btree ("path");--> statement-breakpoint
CREATE INDEX "cwv_samples_metric_idx" ON "cwv_samples" USING btree ("metric");--> statement-breakpoint
CREATE INDEX "cwv_samples_ts_idx" ON "cwv_samples" USING btree ("ts");--> statement-breakpoint
CREATE INDEX "doctrine_podcast_chapter_idx" ON "doctrine_podcast_episodes" USING btree ("chapter_id");--> statement-breakpoint
CREATE INDEX "not_found_log_hits_idx" ON "not_found_log" USING btree ("hits");--> statement-breakpoint
CREATE INDEX "not_found_log_last_seen_idx" ON "not_found_log" USING btree ("last_seen");--> statement-breakpoint
CREATE INDEX "sba_lender_pack_email_idx" ON "sba_lender_pack_purchases" USING btree ("email");--> statement-breakpoint
CREATE INDEX "sba_lender_pack_session_idx" ON "sba_lender_pack_purchases" USING btree ("stripe_session_id");--> statement-breakpoint
CREATE INDEX "sba_lender_pack_token_idx" ON "sba_lender_pack_purchases" USING btree ("access_token");