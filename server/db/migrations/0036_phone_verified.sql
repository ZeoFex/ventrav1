-- Phone confirmed by SMS code (sign-up by SMS, or "Text me a code" in the dashboard). NULL for everyone today.
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_verified_at timestamptz;
--> statement-breakpoint
-- Which way a sign-up code was sent; existing rows are email codes.
ALTER TABLE email_verifications ADD COLUMN IF NOT EXISTS sent_via varchar(10) DEFAULT 'email' NOT NULL;
