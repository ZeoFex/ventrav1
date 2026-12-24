import { describe, expect, it } from "vitest";
import { extractDetailsFromReference } from "@/server/billing/billing-reference";
import { cycleDays, vatPartOf } from "@/server/billing/payment-math";
import { normalizeStaffCode } from "@/server/billing/staff-code";
import { coversMonthsFor, signBody, toWorkspaceEvent } from "@/server/billing/workspace-sync";

const BID = "6f1c2a3b-1234-4cde-8f00-0123456789ab";

describe("billing reference", () => {
    it("reads the business, plan and cycle", () => {
        expect(extractDetailsFromReference(`vpn_${BID}_1781000000000_gro_ann`)).toEqual({ plan: "growth", cycle: "annually", businessId: BID });
        expect(extractDetailsFromReference(`vpn_guest_1781000000000_gro_mon`)).toEqual({ plan: "growth", cycle: "monthly", businessId: null });
        expect(extractDetailsFromReference("abc_123")).toBeNull();
    });
});

describe("payment math", () => {
    it("takes the VAT part out of a VAT-inclusive price", () => {
        expect(vatPartOf(24900, 2000, true)).toBe(4150); // GHS 249 incl. VAT = 207.50 + 41.50
        expect(vatPartOf(24900, 2000, false)).toBe(4980);
        expect(vatPartOf(0)).toBe(0);
        expect(cycleDays("monthly")).toBe(30);
        expect(cycleDays("annually")).toBe(365);
    });
});

describe("staff codes", () => {
    it("accepts Workspace codes only", () => {
        expect(normalizeStaffCode(" zf-ama-7q2 ")).toBe("ZF-AMA-7Q2");
        expect(normalizeStaffCode("ZF-KOJO-GRC")).toBe("ZF-KOJO-GRC");
        expect(normalizeStaffCode("AMA")).toBeNull();
        expect(normalizeStaffCode(undefined)).toBeNull();
    });
});

describe("workspace event", () => {
    it("sends the amount before VAT, the fee and the staff code", () => {
        const e = toWorkspaceEvent(
            { reference: "vpn_x", businessId: BID, email: "o@shop.gh", amountPesewas: 24900, vatPesewas: 4150, feePesewas: 486, paidAt: new Date("2026-12-10T10:00:00Z") },
            { name: "Labone Coffee", broughtByCode: "ZF-AMA-7Q2" },
        );
        expect(e).toEqual({ source: "VENTRAPOS", reference: "vpn_x", kind: "PAYMENT", customerRef: BID, customerName: "Labone Coffee", netPesewas: 20750, vatPesewas: 4150, feePesewas: 486, paidAt: "2026-12-10T10:00:00.000Z", coversMonths: 1, referralCode: "ZF-AMA-7Q2" });
        const noCode = toWorkspaceEvent({ reference: "r", businessId: BID, email: null, amountPesewas: 100, vatPesewas: 0, feePesewas: 0, paidAt: new Date(0) }, { name: "X", broughtByCode: null });
        expect("referralCode" in noCode).toBe(false);
    });
    it("says how many months a pay-ahead payment covers", () => {
        const base = { reference: "r", businessId: BID, email: null, amountPesewas: 100, vatPesewas: 0, feePesewas: 0, paidAt: new Date(0) };
        expect(toWorkspaceEvent({ ...base, cycle: "annually" }, null).coversMonths).toBe(12);
        expect(toWorkspaceEvent({ ...base, cycle: "semiannual" }, null).coversMonths).toBe(6);
        expect(toWorkspaceEvent({ ...base, cycle: "monthly" }, null).coversMonths).toBe(1);
        expect(coversMonthsFor(undefined)).toBe(1);
    });
    it("signs like the Workspace checks (HMAC-SHA256 hex)", () => {
        expect(signBody("{}", "k".repeat(32))).toMatch(/^[0-9a-f]{64}$/);
    });
});
