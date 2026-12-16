CREATE TABLE IF NOT EXISTS "subscription_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" varchar(120) NOT NULL,
	"business_id" uuid,
	"email" varchar(320),
	"plan" varchar(20) NOT NULL,
	"cycle" varchar(20) NOT NULL,
	"amount_pesewas" integer NOT NULL,
	"vat_pesewas" integer DEFAULT 0 NOT NULL,
	"fee_pesewas" integer DEFAULT 0 NOT NULL,
	"channel" varchar(40),
	"recorded_via" varchar(40) NOT NULL,
	"paid_at" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone,
	"workspace_synced_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscription_payments_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "subscription_payments_business_idx" ON "subscription_payments" USING btree ("business_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "subscription_payments_unsynced_idx" ON "subscription_payments" USING btree ("workspace_synced_at");
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN IF NOT EXISTS "brought_by_code" varchar(32);
