import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
    pgEnum,
    boolean,
    integer,
    index,
} from "drizzle-orm/pg-core";

export const superadminStatusEnum = pgEnum("superadmin_status", [
    "active",
    "suspended",
]);

export const superadmins = pgTable(
    "superadmins",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        email: varchar("email", { length: 320 }).notNull().unique(),
        emailNormalized: varchar("email_normalized", { length: 320 })
            .notNull()
            .unique(),
        passwordHash: text("password_hash").notNull(),
        firstName: varchar("first_name", { length: 100 }).notNull(),
        lastName: varchar("last_name", { length: 100 }),
        status: superadminStatusEnum("status").default("active").notNull(),
        lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
        /** Set once the admin proves they own `email` with a code; cleared when the email changes. */
        emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
        /** Copy platform notifications to `email` (only sent once the email is verified). */
        emailNotifications: boolean("email_notifications").default(true).notNull(),
        /** SHA-256 of the pending verification code — the raw code is only emailed. */
        emailVerifyCodeHash: varchar("email_verify_code_hash", { length: 128 }),
        emailVerifyExpiresAt: timestamp("email_verify_expires_at", { withTimezone: true }),
        emailVerifySentAt: timestamp("email_verify_sent_at", { withTimezone: true }),
        emailVerifyAttempts: integer("email_verify_attempts").default(0).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [index("superadmins_email_normalized_idx").on(t.emailNormalized)]
);
