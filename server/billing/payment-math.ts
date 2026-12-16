import { PRICES_INCLUDE_VAT, VAT_RATE_BPS } from "@/config/tax";
import type { BillingCycle } from "@/config/plans";

/** VAT inside an amount (pesewas). With VAT-inclusive prices this is amount × rate / (1 + rate). */
export function vatPartOf(amountPesewas: number, rateBps = VAT_RATE_BPS, inclusive = PRICES_INCLUDE_VAT): number {
    if (amountPesewas <= 0 || rateBps <= 0) return 0;
    return inclusive
        ? amountPesewas - Math.round((amountPesewas * 10000) / (10000 + rateBps))
        : Math.round((amountPesewas * rateBps) / 10000);
}

/** Days a paid cycle adds to the subscription. */
export function cycleDays(cycle: BillingCycle | string): number {
    if (cycle === "annually") return 365;
    if (cycle === "semiannual") return 182;
    return 30;
}
