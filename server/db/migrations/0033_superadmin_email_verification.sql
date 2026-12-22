ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS email_verified_at timestamp with time zone;
--> statement-breakpoint
ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS email_notifications boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS email_verify_code_hash varchar(128);
--> statement-breakpoint
ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS email_verify_expires_at timestamp with time zone;
--> statement-breakpoint
ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS email_verify_sent_at timestamp with time zone;
--> statement-breakpoint
ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS email_verify_attempts integer DEFAULT 0 NOT NULL;
