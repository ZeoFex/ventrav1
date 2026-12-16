import { index, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

/**
 * One row per successful VentraPOS subscription charge. The reference is unique, so a charge
 * reported twice (status poll and webhook) is only ever applied once.
 * Amounts are pesewas. `vatPesewas` is the VAT part of `amountPesewas`; `feePesewas` is Paystack's fee.
 */
export const subscriptionPayments = pgTable(
    "subscription_payments",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        reference: varchar("reference", { length: 120 }).unique().notNull(),
        /** Null for a guest (pre-signup) payment until the account is created. */
        businessId: uuid("business_id"),
        email: varchar("email", { length: 320 }),
        plan: varchar("plan", { length: 20 }).notNull(),
        cycle: varchar("cycle", { length: 20 }).notNull(),
        amountPesewas: integer("amount_pesewas").notNull(),
        vatPesewas: integer("vat_pesewas").default(0).notNull(),
        feePesewas: integer("fee_pesewas").default(0).notNull(),
        channel: varchar("channel", { length: 40 }),
        /** paystack_status | paystack_webhook */
        recordedVia: varchar("recorded_via", { length: 40 }).notNull(),
        paidAt: timestamp("paid_at", { withTimezone: true }).notNull(),
        periodEnd: timestamp("period_end", { withTimezone: true }),
        /** When the payment was reported to the ZeoFex Workspace (null = not yet). */
        workspaceSyncedAt: timestamp("workspace_synced_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [index("subscription_payments_business_idx").on(t.businessId), index("subscription_payments_unsynced_idx").on(t.workspaceSyncedAt)],
);
