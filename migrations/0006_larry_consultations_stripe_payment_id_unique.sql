CREATE TABLE "acquisition_memos" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(64) NOT NULL,
	"user_id" varchar,
	"email" varchar,
	"address" text NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"score" integer,
	"grade" varchar(16),
	"sections" jsonb,
	"pdf_url" text,
	"is_showcase" boolean DEFAULT false NOT NULL,
	"share_token" varchar(64),
	"purchase_source" varchar(24),
	"tier" varchar(8) DEFAULT 'full' NOT NULL,
	"stripe_session_id" varchar,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"generated_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "ask_washbizhub_questions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar(64),
	"ip_hash" varchar(64) NOT NULL,
	"question" text NOT NULL,
	"answer" text,
	"report_context" jsonb,
	"report_address" varchar(500),
	"category" varchar(64),
	"provider" varchar(32),
	"is_public" boolean DEFAULT false NOT NULL,
	"upvotes" integer DEFAULT 0 NOT NULL,
	"status" varchar(32) DEFAULT 'answered' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cleanbi_outcomes" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" varchar,
	"analysis_id" varchar,
	"user_id" varchar,
	"email" varchar,
	"address" text NOT NULL,
	"score" integer,
	"grade" varchar,
	"status" varchar NOT NULL,
	"reported_tpd" numeric(5, 2),
	"reported_revenue" numeric(12, 2),
	"reported_notes" text,
	"follow_up_sent_at" timestamp,
	"source" varchar DEFAULT 'widget',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deal_alert_matches" (
	"id" serial PRIMARY KEY NOT NULL,
	"buy_box_id" integer NOT NULL,
	"listing_id" varchar(200) NOT NULL,
	"source_table" varchar(40) NOT NULL,
	"match_score" integer NOT NULL,
	"match_reasons" jsonb,
	"matched_at" timestamp DEFAULT now() NOT NULL,
	"notified_at" timestamp,
	"dismissed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "email_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"message_id" varchar(128),
	"to_address" varchar(320) NOT NULL,
	"subject" varchar(500),
	"source" varchar(64),
	"status" varchar(32) DEFAULT 'sent' NOT NULL,
	"error_message" text,
	"last_event_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "email_log_message_id_unique" UNIQUE("message_id")
);
--> statement-breakpoint
CREATE TABLE "free_report_claims" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar NOT NULL,
	"ip_hash" varchar,
	"address" text NOT NULL,
	"status" varchar DEFAULT 'queued' NOT NULL,
	"report_path" text,
	"failure_reason" text,
	"claimed_at" timestamp DEFAULT now() NOT NULL,
	"delivered_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "homepage_tool_clicks" (
	"id" serial PRIMARY KEY NOT NULL,
	"bucket" varchar(32) NOT NULL,
	"label" varchar(128) NOT NULL,
	"user_id" varchar,
	"email" varchar(255),
	"client_id" varchar(64),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "laundromat_plans" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(64) NOT NULL,
	"user_id" varchar,
	"email" varchar,
	"address" text NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"input" jsonb,
	"computed" jsonb,
	"sections" jsonb,
	"pdf_url" text,
	"is_showcase" boolean DEFAULT false NOT NULL,
	"share_token" varchar(64),
	"purchase_source" varchar(24),
	"stripe_session_id" varchar,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"generated_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "opl_valuations" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(64) NOT NULL,
	"user_id" varchar,
	"email" varchar,
	"tier" varchar(16) NOT NULL,
	"status" varchar(16) DEFAULT 'awaiting_intake' NOT NULL,
	"plant_name" text,
	"plant_address" text,
	"contact_name" varchar(128),
	"contact_phone" varchar(32),
	"prepared_for" varchar(200),
	"intake" jsonb,
	"sections" jsonb,
	"opl_score" integer,
	"grade" varchar(8),
	"estimated_value_low" integer,
	"estimated_value_mid" integer,
	"estimated_value_high" integer,
	"pdf_url" text,
	"share_token" varchar(64),
	"intake_token" varchar(64),
	"purchase_source" varchar(24),
	"stripe_session_id" varchar,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"intake_submitted_at" timestamp,
	"generated_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "property_score_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"property_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"score" integer,
	"grade" text,
	"competitor_count" integer,
	"captured_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "simulation_scenarios" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(64) NOT NULL,
	"user_id" varchar,
	"email" varchar,
	"audience" varchar(16) DEFAULT 'buyer' NOT NULL,
	"address" text,
	"lat" double precision,
	"lng" double precision,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"input" jsonb,
	"result" jsonb,
	"is_showcase" boolean DEFAULT false NOT NULL,
	"share_token" varchar(64),
	"purchase_source" varchar(24),
	"stripe_session_id" varchar,
	"pdf_url" text,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"generated_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "usage_quotas" (
	"id" serial PRIMARY KEY NOT NULL,
	"feature" varchar(32) NOT NULL,
	"identifier" varchar(128) NOT NULL,
	"period_key" varchar(32) NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"unique_keys" text[],
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cleanbi_usage" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "equipment_listings" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "business_listing_inquiries" ADD COLUMN "client_id" varchar(64);--> statement-breakpoint
ALTER TABLE "cleanbi_testimonials" ADD COLUMN "business" varchar(120);--> statement-breakpoint
ALTER TABLE "cleanbi_testimonials" ADD COLUMN "photo_url" text;--> statement-breakpoint
ALTER TABLE "cleanbi_testimonials" ADD COLUMN "source" varchar(32);--> statement-breakpoint
ALTER TABLE "cleanbi_usage" ADD COLUMN "ip_hash" varchar;--> statement-breakpoint
ALTER TABLE "email_subscribers" ADD COLUMN "client_id" varchar(64);--> statement-breakpoint
ALTER TABLE "equipment_inquiries" ADD COLUMN "client_id" varchar(64);--> statement-breakpoint
ALTER TABLE "hood_subscriptions" ADD COLUMN "client_id" varchar(64);--> statement-breakpoint
ALTER TABLE "larry_consultations" ADD COLUMN "client_id" varchar(64);--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "client_id" varchar(64);--> statement-breakpoint
ALTER TABLE "partial_lead_saves" ADD COLUMN "client_id" varchar(64);--> statement-breakpoint
ALTER TABLE "template_leads" ADD COLUMN "client_id" varchar(64);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "subscription_updated_at" timestamp;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "tos_accepted_at" timestamp;--> statement-breakpoint
ALTER TABLE "cleanbi_outcomes" ADD CONSTRAINT "cleanbi_outcomes_report_id_cleanbi_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."cleanbi_reports"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cleanbi_outcomes" ADD CONSTRAINT "cleanbi_outcomes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deal_alert_matches" ADD CONSTRAINT "deal_alert_matches_buy_box_id_saved_alerts_id_fk" FOREIGN KEY ("buy_box_id") REFERENCES "public"."saved_alerts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "acq_memo_slug_idx" ON "acquisition_memos" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "acq_memo_user_idx" ON "acquisition_memos" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "acq_memo_showcase_idx" ON "acquisition_memos" USING btree ("is_showcase");--> statement-breakpoint
CREATE INDEX "acq_memo_status_idx" ON "acquisition_memos" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ask_wbh_user_idx" ON "ask_washbizhub_questions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "ask_wbh_ip_idx" ON "ask_washbizhub_questions" USING btree ("ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "ask_wbh_public_idx" ON "ask_washbizhub_questions" USING btree ("is_public","created_at");--> statement-breakpoint
CREATE INDEX "idx_cleanbi_outcomes_report" ON "cleanbi_outcomes" USING btree ("report_id");--> statement-breakpoint
CREATE INDEX "idx_cleanbi_outcomes_analysis" ON "cleanbi_outcomes" USING btree ("analysis_id");--> statement-breakpoint
CREATE INDEX "idx_cleanbi_outcomes_email" ON "cleanbi_outcomes" USING btree ("email");--> statement-breakpoint
CREATE INDEX "idx_cleanbi_outcomes_status" ON "cleanbi_outcomes" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_cleanbi_outcomes_user" ON "cleanbi_outcomes" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "deal_alert_matches_uniq" ON "deal_alert_matches" USING btree ("buy_box_id","listing_id","source_table");--> statement-breakpoint
CREATE INDEX "deal_alert_matches_buybox_idx" ON "deal_alert_matches" USING btree ("buy_box_id");--> statement-breakpoint
CREATE INDEX "deal_alert_matches_notified_idx" ON "deal_alert_matches" USING btree ("notified_at");--> statement-breakpoint
CREATE INDEX "email_log_status_idx" ON "email_log" USING btree ("status");--> statement-breakpoint
CREATE INDEX "email_log_source_idx" ON "email_log" USING btree ("source");--> statement-breakpoint
CREATE INDEX "email_log_created_idx" ON "email_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "free_report_claims_email_idx" ON "free_report_claims" USING btree ("email");--> statement-breakpoint
CREATE INDEX "free_report_claims_ip_idx" ON "free_report_claims" USING btree ("ip_hash");--> statement-breakpoint
CREATE INDEX "htc_bucket_created_idx" ON "homepage_tool_clicks" USING btree ("bucket","created_at");--> statement-breakpoint
CREATE INDEX "htc_created_idx" ON "homepage_tool_clicks" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "htc_email_created_idx" ON "homepage_tool_clicks" USING btree ("email","created_at");--> statement-breakpoint
CREATE INDEX "htc_client_created_idx" ON "homepage_tool_clicks" USING btree ("client_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "laundromat_plan_slug_idx" ON "laundromat_plans" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "laundromat_plan_user_idx" ON "laundromat_plans" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "laundromat_plan_showcase_idx" ON "laundromat_plans" USING btree ("is_showcase");--> statement-breakpoint
CREATE INDEX "laundromat_plan_status_idx" ON "laundromat_plans" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "opl_val_slug_idx" ON "opl_valuations" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "opl_val_intake_token_idx" ON "opl_valuations" USING btree ("intake_token");--> statement-breakpoint
CREATE UNIQUE INDEX "opl_val_stripe_session_idx" ON "opl_valuations" USING btree ("stripe_session_id");--> statement-breakpoint
CREATE INDEX "opl_val_user_idx" ON "opl_valuations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "opl_val_status_idx" ON "opl_valuations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "opl_val_email_idx" ON "opl_valuations" USING btree ("email");--> statement-breakpoint
CREATE INDEX "property_score_history_property_idx" ON "property_score_history" USING btree ("property_id","captured_at");--> statement-breakpoint
CREATE INDEX "property_score_history_user_idx" ON "property_score_history" USING btree ("user_id","captured_at");--> statement-breakpoint
CREATE UNIQUE INDEX "simulation_scenario_slug_idx" ON "simulation_scenarios" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "simulation_scenario_user_idx" ON "simulation_scenarios" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "simulation_scenario_showcase_idx" ON "simulation_scenarios" USING btree ("is_showcase");--> statement-breakpoint
CREATE INDEX "simulation_scenario_status_idx" ON "simulation_scenarios" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "usage_quotas_feature_id_period_idx" ON "usage_quotas" USING btree ("feature","identifier","period_key");--> statement-breakpoint
CREATE INDEX "usage_quotas_feature_idx" ON "usage_quotas" USING btree ("feature");--> statement-breakpoint
CREATE INDEX "biz_listing_inquiries_client_id_idx" ON "business_listing_inquiries" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "email_subscribers_client_id_idx" ON "email_subscribers" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "equipment_inquiries_client_id_idx" ON "equipment_inquiries" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "hood_subs_client_id_idx" ON "hood_subscriptions" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "larry_consultations_client_id_idx" ON "larry_consultations" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "leads_client_id_idx" ON "leads" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "partial_lead_saves_client_id_idx" ON "partial_lead_saves" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "template_leads_client_id_idx" ON "template_leads" USING btree ("client_id");--> statement-breakpoint
ALTER TABLE "larry_consultations" ADD CONSTRAINT "larry_consultations_stripe_payment_id_unique" UNIQUE("stripe_payment_id");