import { describe, expect, it, vi } from "vitest";
vi.mock("../../db", () => ({ db: {} }));
import { maskPhone, textablePhoneKey } from "../phone-confirm";

describe("phone confirm helpers", () => {
    it("accepts Ghana numbers in the usual forms", () => {
        expect(textablePhoneKey("024 123 4567")).toBe("233241234567");
        expect(textablePhoneKey("+233241234567")).toBe("233241234567");
    });
    it("refuses blanks and short numbers", () => {
        expect(textablePhoneKey("")).toBeNull();
        expect(textablePhoneKey(null)).toBeNull();
        expect(textablePhoneKey("12345")).toBeNull();
    });
    it("shows only the last 3 digits", () => {
        expect(maskPhone("0241234567")).toBe("•••• ••• 567");
    });
});
