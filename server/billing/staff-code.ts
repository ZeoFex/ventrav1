/** ZeoFex Workspace staff referral codes look like ZF-AMA-7Q2. Anything else is ignored. */
export function normalizeStaffCode(raw: string | null | undefined): string | null {
    const code = (raw ?? "").trim().toUpperCase();
    return /^ZF-[A-Z]{1,4}-[2-9A-Z]{3}$/.test(code) ? code : null;
}

/**
 * The company's own code (the Founder and CEO's Workspace code). A shop that
 * signs up with no staff code and no referral code or number is tagged to it,
 * so every shop has a source. The Workspace pays no commission on it.
 * DEFAULT_BROUGHT_BY_CODE can replace it without a code change.
 */
export const HOUSE_STAFF_CODE = "ZF-CEO-ZF2";

export function houseStaffCode(): string {
    return normalizeStaffCode(process.env.DEFAULT_BROUGHT_BY_CODE) ?? HOUSE_STAFF_CODE;
}
