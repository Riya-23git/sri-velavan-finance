-- Cars and heavy vehicles get separate new / old rates like two-wheelers: new 12%, old 24% (editable in Admin > Auto Finance Settings)
UPDATE "auto_finance_settings" SET "interest_rate" = 12.000, "used_interest_rate" = 24.000
WHERE "category" IN ('FOUR_WHEELER', 'HEAVY_VEHICLE') AND "used_interest_rate" IS NULL;
