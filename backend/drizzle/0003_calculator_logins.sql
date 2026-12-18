CREATE TABLE "calculator_logins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"mobile" varchar(10) NOT NULL,
	"category" "auto_category" NOT NULL,
	"vehicle_condition" varchar(4),
	"vehicle_price" numeric(14, 2) NOT NULL,
	"down_payment" numeric(14, 2) NOT NULL,
	"finance_amount" numeric(14, 2) NOT NULL,
	"tenure_months" integer NOT NULL,
	"monthly_emi" numeric(14, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "calculator_logins_session_category_idx" ON "calculator_logins" USING btree ("session_id","category");--> statement-breakpoint
CREATE INDEX "calculator_logins_updated_idx" ON "calculator_logins" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "calculator_logins_mobile_idx" ON "calculator_logins" USING btree ("mobile");