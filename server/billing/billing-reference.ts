import {
    CYCLE_REF_CODES,
    PLAN_REF_CODES,
    type BillingCycle,
    type PlanId,
} from "@/config/plans";

/**
 * Paystack MoMo reference format: vpn_{businessId}_{timestamp}_{planCode}_{cycleCode}
 * planCode: sta, sho, gro, pro — cycleCode: mon | six | ann
 */
export type ParsedBillingReference = {
    plan: PlanId;
    cycle: BillingCycle;
    /** The business the charge was made for, or null for a guest (pre-signup) checkout. */
    businessId: string | null;
};

export function makeBillingReference(
    businessId: string | null,
    plan: PlanId,
    cycle: BillingCycle,
    now = Date.now(),
): string {
    return `vpn_${businessId || "guest"}_${now}_${PLAN_REF_CODES[plan]}_${CYCLE_REF_CODES[cycle]}`;
}

export function extractDetailsFromReference(
    ref: string,
): ParsedBillingReference | null {
    const parts = ref.split("_");
    if (parts.length < 4 || parts[0] !== "vpn") return null;

    const planCode = parts[3].toLowerCase();
    const plan =
        (Object.entries(PLAN_REF_CODES).find(([, code]) => code === planCode)?.[0] as PlanId | undefined) ??
        "starter";

    let cycle: BillingCycle = "monthly";
    if (parts.length >= 5) {
        const cycleCode = parts[4].toLowerCase();
        cycle =
            (Object.entries(CYCLE_REF_CODES).find(([, code]) => code === cycleCode)?.[0] as BillingCycle | undefined) ??
            "monthly";
    }

    const businessId = parts[1] && parts[1] !== "guest" ? parts[1] : null;
    return { plan, cycle, businessId };
}
