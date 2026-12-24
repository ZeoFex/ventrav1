/**
 * Confirm a shop owner's phone number with an SMS code, from the dashboard.
 * (Owners who chose "send my code by SMS" at sign-up are confirmed already.)
 *
 * The code always goes to the number saved on the account. Codes are kept as hashes in
 * password_reset_codes with account_type "user_phone", so they never mix with reset codes.
 * A confirmed phone is what lets a promoter's shop count in the ZeoFex Workspace.
 */
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema/users";
import { passwordResetCodes } from "../db/schema/password-reset-codes";
import { generateOtp, verifyOtp } from "./otp-service";
import { sendOtpSms } from "./sms-service";
import { normalizeGhanaPhone, phoneNormalizedKey } from "./phone-utils";
import { OTP_MAX_ATTEMPTS, OTP_TTL } from "../config/auth-config";
import { AuthError } from "./auth-service";

export const PHONE_CODE_ACCOUNT_TYPE = "user_phone";
/** At most this many codes per account per hour (SMS costs money). */
export const PHONE_CODES_PER_HOUR = 3;

export type PhoneConfirmStatus = { phone: string | null; confirmed: boolean; canConfirm: boolean };

/** A Ghana number we can text: digits-only key 233XXXXXXXXX. */
export function textablePhoneKey(phone: string | null | undefined): string | null {
    if (!phone?.trim()) return null;
    const key = phoneNormalizedKey(phone);
    return key.length === 12 && key.startsWith("233") ? key : null;
}

/** Show only the last 3 digits, e.g. "•••• ••• 678". */
export function maskPhone(phone: string): string {
    const digits = phone.replace(/\D/g, "");
    return digits.length < 4 ? "•••" : `•••• ••• ${digits.slice(-3)}`;
}

async function loadUser(userId: string) {
    const [u] = await db
        .select({ id: users.id, phone: users.phone, phoneVerifiedAt: users.phoneVerifiedAt })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
    return u ?? null;
}

export async function getPhoneConfirmStatus(userId: string): Promise<PhoneConfirmStatus> {
    const u = await loadUser(userId);
    if (!u) return { phone: null, confirmed: false, canConfirm: false };
    return {
        phone: u.phone ? maskPhone(u.phone) : null,
        confirmed: !!u.phoneVerifiedAt,
        canConfirm: !u.phoneVerifiedAt && !!textablePhoneKey(u.phone),
    };
}

/** Send a code to the saved number. Returns the code only in development. */
export async function requestPhoneConfirmCode(userId: string): Promise<{ devCode?: string }> {
    const u = await loadUser(userId);
    if (!u) throw new AuthError("NOT_FOUND", "Account not found.");
    if (u.phoneVerifiedAt) throw new AuthError("ALREADY_VERIFIED", "Your phone number is already confirmed.");
    if (!textablePhoneKey(u.phone)) {
        throw new AuthError("NO_PHONE", "Add a Ghana phone number in your profile first.");
    }

    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const [{ n }] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(passwordResetCodes)
        .where(
            and(
                eq(passwordResetCodes.accountType, PHONE_CODE_ACCOUNT_TYPE),
                eq(passwordResetCodes.accountId, u.id),
                gte(passwordResetCodes.createdAt, hourAgo),
            ),
        );
    if (n >= PHONE_CODES_PER_HOUR) {
        throw new AuthError("RATE_LIMITED", "Too many codes sent. Try again in an hour.");
    }

    const { code, codeHash } = generateOtp();
    await db.insert(passwordResetCodes).values({
        accountType: PHONE_CODE_ACCOUNT_TYPE,
        accountId: u.id,
        codeHash,
        expiresAt: new Date(Date.now() + OTP_TTL * 1000),
    });

    const sms = await sendOtpSms({ to: normalizeGhanaPhone(u.phone!), code });
    if (!sms.success) console.error("[Phone confirm] SMS was not sent");

    return process.env.NODE_ENV === "development" ? { devCode: code } : {};
}

/** Check the typed code and mark the phone confirmed. */
export async function verifyPhoneConfirmCode(userId: string, code: string): Promise<void> {
    const invalid = () => new AuthError("INVALID_OTP", "That code is wrong or has expired. Send a new code.");
    const u = await loadUser(userId);
    if (!u) throw invalid();
    if (u.phoneVerifiedAt) return;

    const [record] = await db
        .select()
        .from(passwordResetCodes)
        .where(and(eq(passwordResetCodes.accountType, PHONE_CODE_ACCOUNT_TYPE), eq(passwordResetCodes.accountId, u.id)))
        .orderBy(desc(passwordResetCodes.createdAt))
        .limit(1);

    if (!record || record.usedAt || new Date() > record.expiresAt) throw invalid();
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
        throw new AuthError("OTP_EXHAUSTED", "Too many wrong codes. Send a new code.");
    }
    if (!verifyOtp(code.trim(), record.codeHash)) {
        await db
            .update(passwordResetCodes)
            .set({ attempts: record.attempts + 1 })
            .where(eq(passwordResetCodes.id, record.id));
        throw invalid();
    }

    const now = new Date();
    await db.transaction(async (tx) => {
        await tx.update(passwordResetCodes).set({ verifiedAt: now, usedAt: now }).where(eq(passwordResetCodes.id, record.id));
        await tx.update(users).set({ phoneVerifiedAt: now, updatedAt: now }).where(eq(users.id, u.id));
    });
}
