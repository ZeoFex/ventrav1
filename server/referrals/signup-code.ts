import { sql } from "drizzle-orm";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { houseStaffCode, normalizeStaffCode } from "@/server/billing/staff-code";
import { resolveReferrerBusinessIdFromCode } from "@/server/referrals/referral-service";

export type SignupCodeInput = {
    /** What the person typed (or a ?ref= link filled in): a staff code, a shop's referral code, or a shop's phone number. */
    referralCode?: string;
    /** A ?staff= link code. */
    staffCode?: string;
};

export type SignupCodeResult = {
    referredByBusinessId: string | null;
    broughtByCode: string | null;
};

export type SignupCodeLookup = {
    shopByCode: (code: string) => Promise<string | null>;
    /** Shop ids whose phone ends with these digits. */
    shopsByPhone: (lastDigits: string) => Promise<string[]>;
    houseCode: () => string;
};

export class SignupCodeError extends Error {}

const NOT_FOUND =
    "We couldn't find that referral code or number. Check it, or leave the box empty.";

/** A phone number: mostly digits, at least 9 of them. */
function phoneDigits(raw: string): string | null {
    if (!/^[+\d\s()-]+$/.test(raw)) return null;
    const digits = raw.replace(/\D/g, "");
    return digits.length >= 9 ? digits.slice(-9) : null;
}

export async function resolveSignupCodes(
    input: SignupCodeInput,
    lookup: SignupCodeLookup = defaultLookup,
): Promise<SignupCodeResult> {
    let broughtByCode = normalizeStaffCode(input.staffCode);
    let referredByBusinessId: string | null = null;

    const typed = input.referralCode?.trim();
    if (typed) {
        const staff = normalizeStaffCode(typed);
        const digits = staff ? null : phoneDigits(typed);
        if (staff) {
            broughtByCode = staff;
        } else if (digits) {
            const ids = await lookup.shopsByPhone(digits);
            if (ids.length === 1) referredByBusinessId = ids[0];
            else if (ids.length > 1)
                throw new SignupCodeError(
                    "That number belongs to more than one shop. Ask them for their referral code instead.",
                );
            else throw new SignupCodeError(NOT_FOUND);
        } else {
            referredByBusinessId = await lookup.shopByCode(typed);
            if (!referredByBusinessId) throw new SignupCodeError(NOT_FOUND);
        }
    }

    // No staff code and no referring shop: tag the shop to the company's own code.
    if (!broughtByCode && !referredByBusinessId) broughtByCode = lookup.houseCode();

    return { referredByBusinessId, broughtByCode };
}

const defaultLookup: SignupCodeLookup = {
    shopByCode: (code) => resolveReferrerBusinessIdFromCode(code),
    shopsByPhone: async (lastDigits) => {
        const rows = await db
            .select({ id: businesses.id })
            .from(businesses)
            .where(sql`right(regexp_replace(coalesce(${businesses.phone}, ''), '\\D', '', 'g'), 9) = ${lastDigits}`)
            .limit(2);
        return rows.map((r) => r.id);
    },
    houseCode: houseStaffCode,
};
