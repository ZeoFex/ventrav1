import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { pendingSubscriptions } from "@/server/db/schema/pending-subscriptions";
import { subscriptionPayments } from "@/server/db/schema/subscription-payments";
import { sendSubscriptionEmail } from "@/server/auth/email-service";
import {
    consumeReservedReferralDiscount,
    recordQualificationOnFirstPaidCharge,
} from "@/server/referrals/referral-service";
import { extractDetailsFromReference } from "@/server/billing/billing-reference";
import { cycleDays, vatPartOf } from "@/server/billing/payment-math";
import { computePeriodEndAfterAddingDays } from "@/server/billing/subscription-period";
import { syncPaymentToWorkspace } from "@/server/billing/workspace-sync";

export type SuccessfulCharge = {
    reference: string;
    /** What Paystack charged, in pesewas. */
    amountPesewas: number;
    feePesewas?: number | null;
    channel?: string | null;
    paidAt?: Date | null;
    email?: string | null;
    firstName?: string | null;
    recordedVia: "paystack_status" | "paystack_webhook";
};

/**
 * The one place a successful subscription charge takes effect, whether the status poll or the
 * Paystack webhook sees it first. The payment row is inserted with a unique reference, so the plan
 * is extended, referral rewards applied and the receipt sent exactly once per charge.
 */
export async function recordSuccessfulSubscriptionPayment(c: SuccessfulCharge): Promise<{ applied: boolean; businessId: string | null }> {
    const parsed = extractDetailsFromReference(c.reference);
    if (!parsed || c.amountPesewas <= 0) return { applied: false, businessId: null };
    const paidAt = c.paidAt && !Number.isNaN(c.paidAt.getTime()) ? c.paidAt : new Date();
    const email = c.email?.trim().toLowerCase() || null;

    const outcome = await db.transaction(async (tx) => {
        const [row] = await tx
            .insert(subscriptionPayments)
            .values({
                reference: c.reference,
                businessId: parsed.businessId,
                email,
                plan: parsed.plan,
                cycle: parsed.cycle,
                amountPesewas: c.amountPesewas,
                vatPesewas: vatPartOf(c.amountPesewas),
                feePesewas: Math.max(0, Math.round(c.feePesewas ?? 0)),
                channel: c.channel ?? null,
                recordedVia: c.recordedVia,
                paidAt,
            })
            .onConflictDoNothing({ target: subscriptionPayments.reference })
            .returning({ id: subscriptionPayments.id });
        if (!row) return null; // already recorded: nothing more to do

        if (!parsed.businessId) {
            if (email)
                await tx
                    .insert(pendingSubscriptions)
                    .values({ email, plan: parsed.plan, cycle: parsed.cycle, reference: c.reference, status: "success", amount: String(c.amountPesewas) })
                    .onConflictDoUpdate({ target: pendingSubscriptions.reference, set: { status: "success" } });
            return { id: row.id, businessId: null };
        }

        const [biz] = await tx
            .select({ currentPeriodEnd: businesses.currentPeriodEnd })
            .from(businesses)
            .where(eq(businesses.id, parsed.businessId));
        if (!biz) return { id: row.id, businessId: null };
        const periodEnd = computePeriodEndAfterAddingDays({ currentPeriodEnd: biz.currentPeriodEnd, days: cycleDays(parsed.cycle) });
        await tx
            .update(businesses)
            .set({ plan: parsed.plan, subscriptionStatus: "active", currentPeriodEnd: periodEnd, updatedAt: new Date() })
            .where(eq(businesses.id, parsed.businessId));
        await tx.update(subscriptionPayments).set({ periodEnd }).where(eq(subscriptionPayments.id, row.id));
        return { id: row.id, businessId: parsed.businessId };
    });
    if (!outcome) return { applied: false, businessId: parsed.businessId };

    if (outcome.businessId) {
        await recordQualificationOnFirstPaidCharge(outcome.businessId, c.reference);
        await consumeReservedReferralDiscount(outcome.businessId);
    }
    if (email)
        await sendSubscriptionEmail({
            to: email,
            firstName: c.firstName ?? "",
            planName: parsed.plan.charAt(0).toUpperCase() + parsed.plan.slice(1),
            amount: (c.amountPesewas / 100).toFixed(2),
            cycle: parsed.cycle,
        }).catch((err) => console.error("[recordSuccessfulSubscriptionPayment] Email:", err));
    await syncPaymentToWorkspace(outcome.id).catch((err) => console.error("[recordSuccessfulSubscriptionPayment] Workspace sync:", err));
    return { applied: true, businessId: outcome.businessId };
}
