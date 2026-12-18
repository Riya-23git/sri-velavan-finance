CREATE TYPE "public"."follow_up" AS ENUM('TO_CALL', 'INTERESTED', 'NOT_INTERESTED');--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "follow_up" "follow_up" DEFAULT 'TO_CALL' NOT NULL;--> statement-breakpoint
-- People who signed in before this change are listed under Customers too
INSERT INTO "customers" ("name", "mobile", "created_at")
SELECT DISTINCT ON ("mobile") "name", "mobile", min("created_at") OVER (PARTITION BY "mobile")
FROM "calculator_logins" ORDER BY "mobile", "updated_at" DESC
ON CONFLICT ("mobile") DO UPDATE SET "name" = coalesce("customers"."name", excluded."name");
