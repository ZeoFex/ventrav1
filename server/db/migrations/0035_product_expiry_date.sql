-- Optional expiry day typed on Add product / Edit product. Blank (NULL) for every existing product.
ALTER TABLE products ADD COLUMN IF NOT EXISTS expiry_date date;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS products_business_expiry_idx ON products (business_id, expiry_date) WHERE expiry_date IS NOT NULL;
