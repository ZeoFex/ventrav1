ALTER TABLE shoppers ADD COLUMN IF NOT EXISTS name varchar(120);
--> statement-breakpoint
ALTER TABLE shop_conversations ADD COLUMN IF NOT EXISTS shop_read_at timestamp with time zone;
