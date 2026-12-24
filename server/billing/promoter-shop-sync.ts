import { and, gte, isNotNull, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { signBody, workspaceConfig } from "@/server/billing/workspace-sync";

/**
 * Daily report of new shops that signed up with a staff/promoter code, so the ZeoFex
 * Workspace can count which promoter shops qualify (products, first-month sales).
 * Signed like the payment events (x-zeofex-signature, HMAC-SHA256 with MONEY_EVENTS_SECRET).
 * Codes that are not a promoter's are ignored by the Workspace.
 */

export const PROMOTER_LOOKBACK_DAYS = 60;
export const FIRST_MONTH_DAYS = 30;
export const SHOPS_PER_CALL = 500;

export type PromoterShopReport = {
    shopRef: string;
    shopName: string;
    referralCode: string;
    registeredAt: string;
    /** The shop's account proved its phone with an SMS code (at sign-up or from the dashboard). */
    phoneConfirmed: boolean;
    /** Whether the shop's account email was confirmed with the sign-up code. */
    emailConfirmed: boolean;
    products: number;
    /** Sales recorded in the shop's first 30 days only. */
    sales: number;
};

export type PromoterShopsBody = { source: "VENTRAPOS"; shops: PromoterShopReport[] };

/** WORKSPACE_PROMOTERS_URL, or /api/promoters/shops on the same host as WORKSPACE_EVENTS_URL. */
export function promoterShopsUrl(): string | null {
    const explicit = process.env.WORKSPACE_PROMOTERS_URL?.trim();
    if (explicit) return explicit.startsWith("https://") || explicit.startsWith("http://localhost") ? explicit : null;
    const cfg = workspaceConfig();
    if (!cfg) return null;
    try {
        return new URL("/api/promoters/shops", cfg.url).toString();
    } catch {
        return null;
    }
}

export function chunkShops<T>(items: T[], size = SHOPS_PER_CALL): T[][] {
    const out: T[][] = [];
    for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
    return out;
}

type ShopRow = {
    id: string;
    name: string;
    broughtByCode: string | null;
    createdAt: Date;
    products: number;
    sales: number;
    emailConfirmed: boolean;
    phoneConfirmed: boolean;
};

export function toPromoterShopReport(r: ShopRow): PromoterShopReport | null {
    const code = r.broughtByCode?.trim();
    if (!code) return null;
    return {
        shopRef: r.id,
        shopName: r.name,
        referralCode: code,
        registeredAt: r.createdAt.toISOString(),
        phoneConfirmed: Boolean(r.phoneConfirmed),
        emailConfirmed: Boolean(r.emailConfirmed),
        products: Number(r.products) || 0,
        sales: Number(r.sales) || 0,
    };
}

/** Shops with a code that registered in the last 60 days, with product and first-month sale counts. */
export async function loadPromoterShops(now = new Date()): Promise<PromoterShopReport[]> {
    const since = new Date(now.getTime() - PROMOTER_LOOKBACK_DAYS * 24 * 60 * 60 * 1000);
    const rows = await db
        .select({
            id: businesses.id,
            name: businesses.name,
            broughtByCode: businesses.broughtByCode,
            createdAt: businesses.createdAt,
            products: sql<number>`(select count(*)::int from products p where p.business_id = "businesses"."id" and p.status <> 'archived')`,
            sales: sql<number>`(select count(*)::int from sales s where s.business_id = "businesses"."id"
                and s.status in ('completed', 'partially_refunded')
                and s.created_at < "businesses"."created_at" + interval '${sql.raw(String(FIRST_MONTH_DAYS))} days')`,
            emailConfirmed: sql<boolean>`coalesce((select bool_or(u.email_verified) from users u where u.business_id = "businesses"."id"), false)`,
            phoneConfirmed: sql<boolean>`coalesce((select bool_or(u.phone_verified_at is not null) from users u where u.business_id = "businesses"."id"), false)`,
        })
        // Subqueries name the outer table in full: drizzle prints bare column names in a one-table select.
        .from(businesses)
        .where(and(isNotNull(businesses.broughtByCode), gte(businesses.createdAt, since)));
    return rows.map(toPromoterShopReport).filter((r): r is PromoterShopReport => r !== null);
}

/** Send the daily report in batches of 500. Does nothing until the Workspace link is configured. */
export async function syncPromoterShops(): Promise<{ shops: number; calls: number; failed: number }> {
    const cfg = workspaceConfig();
    const url = promoterShopsUrl();
    if (!cfg || !url) return { shops: 0, calls: 0, failed: 0 };
    const shops = await loadPromoterShops();
    let calls = 0, failed = 0;
    for (const batch of chunkShops(shops)) {
        const body = JSON.stringify({ source: "VENTRAPOS", shops: batch } satisfies PromoterShopsBody);
        try {
            const res = await fetch(url, {
                method: "POST",
                headers: { "content-type": "application/json", "x-zeofex-signature": signBody(body, cfg.secret) },
                body,
                signal: AbortSignal.timeout(15_000),
            });
            if (!res.ok) throw new Error(`Workspace answered ${res.status}`);
            calls++;
        } catch (err) {
            failed++;
            console.error("[promoter-shop-sync]", err instanceof Error ? err.message : err);
        }
    }
    return { shops: shops.length, calls, failed };
}
