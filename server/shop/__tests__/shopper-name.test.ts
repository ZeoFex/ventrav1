import { describe, expect, it } from "vitest";
import { placeholderCustomerName, shopperDisplayName } from "../shopper-name";

describe("shopper names", () => {
    it("uses the chosen account name", () => {
        expect(shopperDisplayName({ name: "  Ama Mensah ", phone: "0245551234" })).toBe("Ama Mensah");
    });

    it("falls back to the last four phone digits for older accounts", () => {
        expect(shopperDisplayName({ name: null, phone: "+233 24 555 1234" })).toBe("Customer 1234");
        expect(placeholderCustomerName("")).toBe("Customer");
    });
});
