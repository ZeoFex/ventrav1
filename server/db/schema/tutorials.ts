import { pgTable, uuid, varchar, text, integer, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { superadmins } from "./superadmins";

export const TUTORIAL_SOURCES = ["upload", "youtube", "vimeo", "link"] as const;
export type TutorialSource = (typeof TUTORIAL_SOURCES)[number];

/** How-to videos about VentraPOS, managed by platform admins and shown to every shop. */
export const tutorials = pgTable(
    "tutorials",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        title: varchar("title", { length: 160 }).notNull(),
        description: text("description"),
        category: varchar("category", { length: 60 }).notNull(),
        source: varchar("source", { length: 16 }).notNull(),
        /** Uploaded file URL, or the YouTube / Vimeo / other page URL. */
        videoUrl: text("video_url").notNull(),
        thumbnailUrl: text("thumbnail_url"),
        durationSeconds: integer("duration_seconds"),
        sortOrder: integer("sort_order").default(0).notNull(),
        isPublished: boolean("is_published").default(true).notNull(),
        viewCount: integer("view_count").default(0).notNull(),
        createdBy: uuid("created_by").references(() => superadmins.id, { onDelete: "set null" }),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [
        index("tutorials_category_idx").on(t.category),
        index("tutorials_published_sort_idx").on(t.isPublished, t.sortOrder),
    ],
);
