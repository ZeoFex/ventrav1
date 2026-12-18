import {
    pgTable,
    uuid,
    varchar,
    integer,
    timestamp,
    index,
} from "drizzle-orm/pg-core";

/**
 * SMS codes for "forgot password" by phone number.
 *
 * One row per code sent. Works for both shop accounts (`users`: owners and staff)
 * and shop customers (`shoppers`), so there is no foreign key; `account_type`
 * says which table `account_id` points at.
 *
 * Flow: code sent (code_hash) -> code typed and checked (verified_at,
 * reset_token_hash) -> new password saved (used_at).
 * Only hashes are stored, never the raw code or token.
 */
export const passwordResetCodes = pgTable(
    "password_reset_codes",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        /** "user" (owner or staff) or "shopper" (shop customer). */
        accountType: varchar("account_type", { length: 20 }).notNull(),
        accountId: uuid("account_id").notNull(),
        codeHash: varchar("code_hash", { length: 128 }).notNull(),
        attempts: integer("attempts").default(0).notNull(),
        /** Set once the right code is typed; the reset token is issued then. */
        verifiedAt: timestamp("verified_at", { withTimezone: true }),
        resetTokenHash: varchar("reset_token_hash", { length: 128 }),
        usedAt: timestamp("used_at", { withTimezone: true }),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index("password_reset_codes_account_idx").on(t.accountType, t.accountId),
        index("password_reset_codes_token_idx").on(t.resetTokenHash),
    ],
);
