CREATE TABLE IF NOT EXISTS tutorials (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title varchar(160) NOT NULL,
    description text,
    category varchar(60) NOT NULL,
    source varchar(16) NOT NULL,
    video_url text NOT NULL,
    thumbnail_url text,
    duration_seconds integer,
    sort_order integer DEFAULT 0 NOT NULL,
    is_published boolean DEFAULT true NOT NULL,
    view_count integer DEFAULT 0 NOT NULL,
    created_by uuid REFERENCES superadmins(id) ON DELETE SET NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tutorials_category_idx ON tutorials (category);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tutorials_published_sort_idx ON tutorials (is_published, sort_order);
