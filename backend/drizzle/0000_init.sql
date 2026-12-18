CREATE TYPE "public"."actor_type" AS ENUM('ADMIN', 'CUSTOMER', 'SYSTEM');--> statement-breakpoint
CREATE TYPE "public"."admin_role" AS ENUM('SUPER_ADMIN', 'ADMIN', 'STAFF');--> statement-breakpoint
CREATE TYPE "public"."auto_category" AS ENUM('TWO_WHEELER', 'FOUR_WHEELER', 'HEAVY_VEHICLE');--> statement-breakpoint
CREATE TYPE "public"."enquiry_status" AS ENUM('SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUESTED', 'CONTACT_CUSTOMER', 'APPROVED', 'REJECTED', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."enquiry_type" AS ENUM('AUTO', 'GOLD', 'GENERAL');--> statement-breakpoint
CREATE TYPE "public"."fee_type" AS ENUM('PERCENT', 'FIXED');--> statement-breakpoint
CREATE TYPE "public"."interest_method" AS ENUM('FLAT', 'REDUCING');--> statement-breakpoint
CREATE TYPE "public"."metal_type" AS ENUM('GOLD_22K', 'SILVER');--> statement-breakpoint
CREATE TYPE "public"."loan_processing_status" AS ENUM('NOT_STARTED', 'DOCUMENTS_PENDING', 'IN_PROCESS', 'SANCTIONED', 'DISBURSED', 'CLOSED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."rate_status" AS ENUM('DRAFT', 'PUBLISHED', 'UNPUBLISHED');--> statement-breakpoint
CREATE TABLE "admin_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"username" varchar(60) NOT NULL,
	"mobile" varchar(10),
	"password_hash" text NOT NULL,
	"role" "admin_role" DEFAULT 'STAFF' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"token_version" integer DEFAULT 0 NOT NULL,
	"failed_logins" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_users_username_unique" UNIQUE("username"),
	CONSTRAINT "admin_users_mobile_unique" UNIQUE("mobile")
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_type" "actor_type" NOT NULL,
	"actor_id" uuid,
	"actor_name" varchar(120),
	"action" varchar(80) NOT NULL,
	"entity" varchar(60) NOT NULL,
	"entity_id" varchar(64),
	"details" jsonb,
	"ip" varchar(64),
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auto_finance_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category" "auto_category" NOT NULL,
	"display_name" varchar(100) NOT NULL,
	"tagline" varchar(200),
	"description" text,
	"enabled" boolean DEFAULT true NOT NULL,
	"interest_rate" numeric(8, 3) NOT NULL,
	"calculation_method" "interest_method" DEFAULT 'REDUCING' NOT NULL,
	"min_loan_amount" numeric(14, 2) NOT NULL,
	"max_loan_amount" numeric(14, 2) NOT NULL,
	"min_tenure_months" integer NOT NULL,
	"max_tenure_months" integer NOT NULL,
	"max_finance_percent" numeric(6, 2) DEFAULT '90' NOT NULL,
	"processing_fee_type" "fee_type" DEFAULT 'PERCENT' NOT NULL,
	"processing_fee_value" numeric(12, 2) DEFAULT '0' NOT NULL,
	"other_fees" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"features" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"image_url" text,
	"updated_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auto_finance_settings_category_unique" UNIQUE("category")
);
--> statement-breakpoint
CREATE TABLE "banners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(150) NOT NULL,
	"subtitle" text,
	"image_url" text,
	"cta_label" varchar(60),
	"cta_link" varchar(255),
	"placement" varchar(30) DEFAULT 'HOME_PROMO' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "branch_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"branch_id" uuid NOT NULL,
	"url" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "branches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"address" text NOT NULL,
	"district" varchar(100) NOT NULL,
	"state" varchar(100) DEFAULT 'Tamil Nadu' NOT NULL,
	"pincode" varchar(6) NOT NULL,
	"phone" varchar(15) NOT NULL,
	"email" varchar(150),
	"map_url" text,
	"latitude" numeric(10, 7),
	"longitude" numeric(10, 7),
	"working_hours" text,
	"is_published" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "branches_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120),
	"mobile" varchar(10) NOT NULL,
	"email" varchar(150),
	"preferred_branch_id" uuid,
	"is_verified" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"token_version" integer DEFAULT 0 NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_mobile_unique" UNIQUE("mobile")
);
--> statement-breakpoint
CREATE TABLE "enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_no" varchar(24) NOT NULL,
	"type" "enquiry_type" NOT NULL,
	"category" varchar(30) NOT NULL,
	"customer_id" uuid NOT NULL,
	"branch_id" uuid,
	"customer_name" varchar(120) NOT NULL,
	"mobile" varchar(10) NOT NULL,
	"email" varchar(150),
	"message" text,
	"inputs" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"customer_calculation" jsonb,
	"system_calculation" jsonb,
	"rate_snapshot" jsonb,
	"requested_amount" numeric(14, 2),
	"system_amount" numeric(14, 2),
	"calculation_difference" numeric(14, 2),
	"admin_verified_amount" numeric(14, 2),
	"status" "enquiry_status" DEFAULT 'SUBMITTED' NOT NULL,
	"processing_status" "loan_processing_status" DEFAULT 'NOT_STARTED' NOT NULL,
	"admin_response" text,
	"reviewed_by_id" uuid,
	"reviewed_at" timestamp with time zone,
	"approved_by_id" uuid,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enquiries_reference_no_unique" UNIQUE("reference_no")
);
--> statement-breakpoint
CREATE TABLE "enquiry_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enquiry_id" uuid NOT NULL,
	"actor_type" "actor_type" NOT NULL,
	"actor_id" uuid,
	"actor_name" varchar(120),
	"action" varchar(60) NOT NULL,
	"from_status" varchar(40),
	"to_status" varchar(40),
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enquiry_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enquiry_id" uuid NOT NULL,
	"admin_id" uuid,
	"note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gold_loan_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"metal" "metal_type" NOT NULL,
	"display_name" varchar(100) NOT NULL,
	"description" text,
	"enabled" boolean DEFAULT true NOT NULL,
	"ltv_percent" numeric(6, 2) NOT NULL,
	"purity_options" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"weight_deduction_percent" numeric(6, 2) DEFAULT '0' NOT NULL,
	"deduction_per_item" numeric(12, 2) DEFAULT '0' NOT NULL,
	"additional_deductions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"processing_fee_type" "fee_type" DEFAULT 'PERCENT' NOT NULL,
	"processing_fee_value" numeric(12, 2) DEFAULT '0' NOT NULL,
	"min_loan_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"max_loan_amount" numeric(14, 2) NOT NULL,
	"min_weight_grams" numeric(10, 3) DEFAULT '1' NOT NULL,
	"max_weight_grams" numeric(10, 3) DEFAULT '5000' NOT NULL,
	"round_down_to" integer DEFAULT 100 NOT NULL,
	"interest_rate_monthly" numeric(6, 3),
	"max_tenure_months" integer,
	"features" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"valuation_notes" text,
	"image_url" text,
	"updated_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gold_loan_settings_metal_unique" UNIQUE("metal")
);
--> statement-breakpoint
CREATE TABLE "metal_rates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"metal" "metal_type" NOT NULL,
	"rate_per_gram" numeric(12, 2) NOT NULL,
	"effective_at" timestamp with time zone NOT NULL,
	"status" "rate_status" DEFAULT 'DRAFT' NOT NULL,
	"notes" text,
	"created_by_id" uuid,
	"published_by_id" uuid,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "otp_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mobile" varchar(10) NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"consumed_at" timestamp with time zone,
	"ip" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_settings" (
	"key" varchar(60) PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_by_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "auto_finance_settings" ADD CONSTRAINT "auto_finance_settings_updated_by_id_admin_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branch_photos" ADD CONSTRAINT "branch_photos_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_preferred_branch_id_branches_id_fk" FOREIGN KEY ("preferred_branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_reviewed_by_id_admin_users_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_approved_by_id_admin_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiry_events" ADD CONSTRAINT "enquiry_events_enquiry_id_enquiries_id_fk" FOREIGN KEY ("enquiry_id") REFERENCES "public"."enquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiry_notes" ADD CONSTRAINT "enquiry_notes_enquiry_id_enquiries_id_fk" FOREIGN KEY ("enquiry_id") REFERENCES "public"."enquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiry_notes" ADD CONSTRAINT "enquiry_notes_admin_id_admin_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gold_loan_settings" ADD CONSTRAINT "gold_loan_settings_updated_by_id_admin_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metal_rates" ADD CONSTRAINT "metal_rates_created_by_id_admin_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metal_rates" ADD CONSTRAINT "metal_rates_published_by_id_admin_users_id_fk" FOREIGN KEY ("published_by_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_updated_by_id_admin_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_entity_idx" ON "audit_logs" USING btree ("entity","entity_id");--> statement-breakpoint
CREATE INDEX "enquiries_status_idx" ON "enquiries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "enquiries_customer_idx" ON "enquiries" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "enquiries_created_idx" ON "enquiries" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "enquiry_events_enquiry_idx" ON "enquiry_events" USING btree ("enquiry_id");--> statement-breakpoint
CREATE INDEX "metal_rates_lookup_idx" ON "metal_rates" USING btree ("metal","status","effective_at");--> statement-breakpoint
CREATE INDEX "otp_mobile_created_idx" ON "otp_requests" USING btree ("mobile","created_at");