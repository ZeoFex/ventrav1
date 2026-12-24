import { describe, expect, it } from "vitest";
import { normalizeExpiryDate } from "../expiry-date";

describe("normalizeExpiryDate", () => {
  it("keeps a real calendar day", () => {
    expect(normalizeExpiryDate("2027-03-15")).toBe("2027-03-15");
    expect(normalizeExpiryDate(" 2028-02-29 ")).toBe("2028-02-29");
  });
  it("takes the day from an ISO timestamp", () => {
    expect(normalizeExpiryDate("2027-03-15T00:00:00.000Z")).toBe("2027-03-15");
  });
  it("turns blanks and bad values into null", () => {
    expect(normalizeExpiryDate("")).toBeNull();
    expect(normalizeExpiryDate(null)).toBeNull();
    expect(normalizeExpiryDate(undefined)).toBeNull();
    expect(normalizeExpiryDate("15/03/2027")).toBeNull();
    expect(normalizeExpiryDate("2027-02-30")).toBeNull();
    expect(normalizeExpiryDate("1999-01-01")).toBeNull();
    expect(normalizeExpiryDate(20270315)).toBeNull();
  });
});
