ALTER TABLE "auto_finance_settings" ADD COLUMN "used_interest_rate" numeric(8, 3);--> statement-breakpoint
-- Two-wheelers: new vehicles keep the existing rate, old vehicles start at 24% (editable in Admin > Auto Finance Settings)
UPDATE "auto_finance_settings" SET "used_interest_rate" = 24.000 WHERE "category" = 'TWO_WHEELER';
