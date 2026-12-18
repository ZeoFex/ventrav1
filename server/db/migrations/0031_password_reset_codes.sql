CREATE TABLE IF NOT EXISTS password_reset_codes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    account_type varchar(20) NOT NULL,
    account_id uuid NOT NULL,
    code_hash varchar(128) NOT NULL,
    attempts integer NOT NULL DEFAULT 0,
    verified_at timestamptz,
    reset_token_hash varchar(128),
    used_at timestamptz,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS password_reset_codes_account_idx ON password_reset_codes (account_type, account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS password_reset_codes_token_idx ON password_reset_codes (reset_token_hash);
--> statement-breakpoint
-- Owners' phone numbers were saved without the lookup key, so "forgot password by phone" could not find them.
UPDATE users
SET phone_normalized = CASE
    WHEN regexp_replace(phone, '\s+', '', 'g') LIKE '+233%' THEN regexp_replace(phone, '\D', '', 'g')
    WHEN regexp_replace(phone, '\s+', '', 'g') LIKE '233%'
        AND length(regexp_replace(phone, '\D', '', 'g')) >= 12 THEN regexp_replace(phone, '\D', '', 'g')
    WHEN regexp_replace(phone, '\s+', '', 'g') LIKE '0%' THEN '233' || substring(regexp_replace(phone, '\D', '', 'g') from 2)
    ELSE regexp_replace(phone, '\D', '', 'g')
END
WHERE phone IS NOT NULL AND phone <> '' AND phone_normalized IS NULL;
