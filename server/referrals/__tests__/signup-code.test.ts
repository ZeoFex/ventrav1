import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db", () => ({ db: {} }));

import { SignupCodeError, resolveSignupCodes, type SignupCodeLookup } from "../signup-code";

const lookup = (over: Partial<SignupCodeLookup> = {}): SignupCodeLookup => ({
    shopByCode: async (code) => (code.toUpperCase() === "MMZ2M5YB" ? "shop-1" : null),
    shopsByPhone: async (digits) => (digits === "551234567" ? ["shop-2"] : []),
    houseCode: () => "ZF-CEO-ZF2",
    ...over,
});

describe("resolveSignupCodes", () => {
    it("tags a shop with no code to the company's own code", async () => {
        expect(await resolveSignupCodes({}, lookup())).toEqual({
            referredByBusinessId: null,
            broughtByCode: "ZF-CEO-ZF2",
        });
    });

    it("takes a typed staff code", async () => {
        expect(await resolveSignupCodes({ referralCode: " zf-ama-7q2 " }, lookup())).toEqual({
            referredByBusinessId: null,
            broughtByCode: "ZF-AMA-7Q2",
        });
    });

    it("keeps a ?staff= link code", async () => {
        const r = await resolveSignupCodes({ staffCode: "ZF-KOFI-ABC" }, lookup());
        expect(r.broughtByCode).toBe("ZF-KOFI-ABC");
    });

    it("finds the referring shop by its code, with no company tag", async () => {
        expect(await resolveSignupCodes({ referralCode: "mmz2m5yb" }, lookup())).toEqual({
            referredByBusinessId: "shop-1",
            broughtByCode: null,
        });
    });

    it("finds the referring shop by its phone number in any format", async () => {
        for (const phone of ["0551234567", "+233 55 123 4567", "233551234567"]) {
            const r = await resolveSignupCodes({ referralCode: phone }, lookup());
            expect(r.referredByBusinessId).toBe("shop-2");
        }
    });

    it("refuses a code or number that matches nothing", async () => {
        await expect(resolveSignupCodes({ referralCode: "NOPE123" }, lookup())).rejects.toBeInstanceOf(SignupCodeError);
        await expect(resolveSignupCodes({ referralCode: "0209999999" }, lookup())).rejects.toBeInstanceOf(SignupCodeError);
    });

    it("refuses a phone number shared by two shops", async () => {
        const l = lookup({ shopsByPhone: async () => ["a", "b"] });
        await expect(resolveSignupCodes({ referralCode: "0551234567" }, l)).rejects.toThrow(/more than one shop/);
    });
});
