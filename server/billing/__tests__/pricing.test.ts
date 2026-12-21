import { describe, expect, it } from "vitest";
import { extractDetailsFromReference, makeBillingReference } from "@/server/billing/billing-reference";
import { cycleDays } from "@/server/billing/payment-math";
import { BILLING_CYCLES, MAX_BRANCHES_BY_PLAN, PLANS, PLAN_IDS, getCycleSaving, getPlanById, getPlanPrice } from "@/config/plans";
import { PLAN_FEATURE_ACCESS, PLAN_LIMITS, getMinimumPlan, getUpgradeFeatures } from "@/config/plan-feature-access";

const BID = "6f1c2a3b-1234-4cde-8f00-0123456789ab";

describe("prices (owner decision Dec 2026, VAT included)", () => {
    it("Starter free, Shop 119, Growth 210 a month", () => {
        expect(getPlanById("starter").priceMonthly).toBe(0);
        expect(getPlanById("shop").priceMonthly).toBe(119);
        expect(getPlanById("growth").priceMonthly).toBe(210);
    });
    it("6 months is 10% off, rounded to the cedi", () => {
        for (const p of PLANS) expect(p.priceSemiannual).toBe(Math.round(p.priceMonthly * 6 * 0.9));
        expect(getPlanPrice(getPlanById("shop"), "semiannual")).toBe(643);
        expect(getPlanPrice(getPlanById("growth"), "semiannual")).toBe(1134);
    });
    it("12 months is 2 months free", () => {
        for (const p of PLANS) expect(p.priceAnnually).toBe(p.priceMonthly * 10);
        expect(getCycleSaving(getPlanById("growth"), "annually")).toBe(420);
        expect(getCycleSaving(getPlanById("shop"), "monthly")).toBe(0);
    });
});

describe("billing reference for every plan and cycle", () => {
    it("round-trips", () => {
        for (const plan of PLAN_IDS) {
            for (const cycle of BILLING_CYCLES) {
                const ref = makeBillingReference(BID, plan, cycle, 1781000000000);
                expect(extractDetailsFromReference(ref)).toEqual({ plan, cycle, businessId: BID });
            }
        }
        expect(makeBillingReference(null, "shop", "semiannual", 1)).toBe("vpn_guest_1_sho_six");
    });
    it("6 months adds 182 days", () => {
        expect(cycleDays("semiannual")).toBe(182);
    });
});

describe("Shop plan features", () => {
    it("has two branches, five staff and one terminal", () => {
        expect(PLAN_LIMITS.shop).toEqual({ maxBranches: 2, maxStaff: 5, maxProducts: -1, maxTerminals: 1 });
        expect(MAX_BRANCHES_BY_PLAN.shop).toBe(2);
        expect(PLAN_FEATURE_ACCESS.shop.branches).toBe(true);
        expect(getMinimumPlan("branches")).toBe("shop");
    });
    it("unlocks reports, barcodes, customers, suppliers, expenses and refunds", () => {
        for (const f of ["reports", "barcodes", "customers", "suppliers-list", "finance-expenses", "sales-refunds", "expiry-batch-tracking"]) {
            expect(PLAN_FEATURE_ACCESS.shop[f]).toBe(true);
        }
    });
    it("keeps stock transfers, register controls, approvals, audit logs and Zuri on Growth", () => {
        for (const f of ["stock-transfers", "open-register", "cash-reconciliation", "approval-workflows", "audit-logs", "reports-z-report", "copilot"]) {
            expect(PLAN_FEATURE_ACCESS.shop[f]).toBe(false);
            expect(getMinimumPlan(f)).toBe("growth");
        }
        expect(getMinimumPlan("barcodes")).toBe("shop");
    });
    it("every plan lists the same features", () => {
        const keys = Object.keys(PLAN_FEATURE_ACCESS.growth).sort();
        for (const plan of PLAN_IDS) expect(Object.keys(PLAN_FEATURE_ACCESS[plan]).sort()).toEqual(keys);
        expect(getUpgradeFeatures("growth")).toContain("copilot");
        expect(getUpgradeFeatures("shop")).toContain("barcodes");
    });
});
