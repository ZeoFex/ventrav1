import crypto from "node:crypto";
import { and, eq, isNotNull, isNull, lt } from "drizzle-orm";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { subscriptionPayments } from "@/server/db/schema/subscription-payments";

/**
 * Reports VentraPOS subscription payments to the ZeoFex Workspace (company income and staff
 * referral commissions). Signed with HMAC-SHA256 over the raw body using MONEY_EVENTS_SECRET.
 * Does nothing until WORKSPACE_EVENTS_URL and MONEY_EVENTS_SECRET are set.
 */
export function workspaceConfig(): { url: string; secret: string } | null {
    const url = process.env.WORKSPACE_EVENTS_URL?.trim() ?? "";
    const secret = process.env.MONEY_EVENTS_SECRET?.trim() ?? "";
    if (!url.startsWith("https://") && !url.startsWith("http://localhost")) return null;
    if (secret.length < 32) return null;
    return { url, secret };
}

export function signBody(body: string, secret: string): string {
    return crypto.createHmac("sha256", secret).update(body).digest("hex");
}

export type WorkspacePaymentEvent = {
    source: "VENTRAPOS";
    reference: string;
    kind: "PAYMENT";
    customerRef: string;
    customerName: string;
    netPesewas: number;
    vatPesewas: number;
    feePesewas: number;
    paidAt: string;
    /** Months this payment pays for (pay-ahead plans): commission is spread month by month. */
    coversMonths: number;
    referralCode?: string;
};

/** 12 for annual, 6 for semiannual, otherwise 1. Always within 1-36. */
export function coversMonthsFor(cycle: string | null | undefined): number {
    if (cycle === "annually") return 12;
    if (cycle === "semiannual") return 6;
    return 1;
}

export function toWorkspaceEvent(
    p: { reference: string; businessId: string | null; email: string | null; amountPesewas: number; vatPesewas: number; feePesewas: number; paidAt: Date; cycle?: string | null },
    biz: { name: string; broughtByCode: string | null } | null,
): WorkspacePaymentEvent {
    return {
        source: "VENTRAPOS",
        reference: p.reference,
        kind: "PAYMENT",
        customerRef: p.businessId ?? p.email ?? p.reference,
        customerName: biz?.name ?? p.email ?? "",
        netPesewas: p.amountPesewas - p.vatPesewas,
        vatPesewas: p.vatPesewas,
        feePesewas: p.feePesewas,
        paidAt: p.paidAt.toISOString(),
        coversMonths: coversMonthsFor(p.cycle),
        ...(biz?.broughtByCode ? { referralCode: biz.broughtByCode } : {}),
    };
}

/** Send one payment. Marks it synced only when the Workspace accepts it. */
export async function syncPaymentToWorkspace(paymentId: string): Promise<boolean> {
    const cfg = workspaceConfig();
    if (!cfg) return false;
    const [p] = await db.select().from(subscriptionPayments).where(eq(subscriptionPayments.id, paymentId)).limit(1);
    if (!p || p.workspaceSyncedAt) return false;
    // A guest payment waits until its shop exists, so commission can follow the right shop.
    if (!p.businessId) return false;
    const [biz] = await db
        .select({ name: businesses.name, broughtByCode: businesses.broughtByCode })
        .from(businesses)
        .where(eq(businesses.id, p.businessId))
        .limit(1);
    const body = JSON.stringify(toWorkspaceEvent(p, biz ?? null));
    const res = await fetch(cfg.url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-zeofex-signature": signBody(body, cfg.secret) },
        body,
        signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Workspace answered ${res.status}`);
    await db.update(subscriptionPayments).set({ workspaceSyncedAt: new Date() }).where(eq(subscriptionPayments.id, p.id));
    return true;
}

/** Retry anything not yet reported (run from the daily cron). */
export async function syncUnsyncedPayments(limit = 200): Promise<{ sent: number; failed: number }> {
    if (!workspaceConfig()) return { sent: 0, failed: 0 };
    const rows = await db
        .select({ id: subscriptionPayments.id })
        .from(subscriptionPayments)
        .where(and(isNull(subscriptionPayments.workspaceSyncedAt), isNotNull(subscriptionPayments.businessId), lt(subscriptionPayments.createdAt, new Date())))
        .limit(limit);
    let sent = 0, failed = 0;
    for (const r of rows) {
        try {
            if (await syncPaymentToWorkspace(r.id)) sent++;
        } catch {
            failed++;
        }
    }
    return { sent, failed };
}
