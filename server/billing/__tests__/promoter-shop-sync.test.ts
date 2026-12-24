import { afterEach, describe, expect, it } from "vitest";
import { chunkShops, promoterShopsUrl, toPromoterShopReport } from "@/server/billing/promoter-shop-sync";

const row = {
    id: "6f1c2a3b-1234-4cde-8f00-0123456789ab",
    name: "Labone Coffee",
    broughtByCode: " ZF-AMA-7Q2 ",
    createdAt: new Date("2026-12-01T09:00:00Z"),
    products: 120,
    sales: 160,
    emailConfirmed: true,
    phoneConfirmed: true,
};

describe("promoter shop report", () => {
    afterEach(() => {
        delete process.env.WORKSPACE_EVENTS_URL;
        delete process.env.WORKSPACE_PROMOTERS_URL;
        delete process.env.MONEY_EVENTS_SECRET;
    });

    it("maps a shop to the Workspace shape", () => {
        expect(toPromoterShopReport(row)).toEqual({
            shopRef: row.id,
            shopName: "Labone Coffee",
            referralCode: "ZF-AMA-7Q2",
            registeredAt: "2026-12-01T09:00:00.000Z",
            phoneConfirmed: true,
            emailConfirmed: true,
            products: 120,
            sales: 160,
        });
    });

    it("skips shops with no code", () => {
        expect(toPromoterShopReport({ ...row, broughtByCode: null })).toBeNull();
        expect(toPromoterShopReport({ ...row, broughtByCode: "  " })).toBeNull();
    });

    it("sends at most 500 shops per call", () => {
        const batches = chunkShops(Array.from({ length: 1201 }, (_, i) => i));
        expect(batches.map((b) => b.length)).toEqual([500, 500, 201]);
        expect(chunkShops([])).toEqual([]);
    });

    it("posts to /api/promoters/shops on the Workspace host", () => {
        process.env.WORKSPACE_EVENTS_URL = "https://ws.example.com/api/money/events";
        process.env.MONEY_EVENTS_SECRET = "k".repeat(32);
        expect(promoterShopsUrl()).toBe("https://ws.example.com/api/promoters/shops");
        process.env.WORKSPACE_PROMOTERS_URL = "https://other.example.com/x";
        expect(promoterShopsUrl()).toBe("https://other.example.com/x");
    });

    it("stays off until the Workspace link is set", () => {
        expect(promoterShopsUrl()).toBeNull();
    });
});
