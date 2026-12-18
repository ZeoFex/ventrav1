/**
 * Forgot password by phone number (SMS code).
 *
 * Works for shop owners, staff and shop customers:
 * 1. requestPhoneResetCode   — send a 6-digit code by SMS to the number on the account
 * 2. verifyPhoneResetCode    — check the typed code; returns a one-time reset token
 * 3. completePhoneReset      — save the new password with that token
 *
 * The code always goes to the phone number saved on the account, never to a
 * number typed by the person asking. Answers never say whether an account exists.
 */
import crypto from "crypto";
import { and, desc, eq, isNull, ne } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema/users";
import { roles, userRoles } from "../db/schema/roles";
import { shoppers } from "../db/schema/shoppers";
import { auditLogs } from "../db/schema/audit-logs";
import { passwordResetCodes } from "../db/schema/password-reset-codes";
import { generateOtp, verifyOtp } from "./otp-service";
import { hashPassword } from "./password-service";
import { sendOtpSms } from "./sms-service";
import { normalizeGhanaPhone, phoneNormalizedKey } from "./phone-utils";
import { OTP_MAX_ATTEMPTS, OTP_TTL, RESET_TOKEN_TTL } from "../config/auth-config";
import { AuthError } from "./auth-service";

export type PhoneResetAccountType = "owner" | "staff" | "customer";

type ResetAccount = {
    table: "user" | "shopper";
    id: string;
    phone: string;
    businessId?: string;
};

/** Ghana digits-only key (233XXXXXXXXX), or null when the number is not usable. */
export function resetPhoneKey(phone: string): string | null {
    const key = phoneNormalizedKey(phone);
    if (key.length < 12 || !key.startsWith("233")) return null;
    return key;
}

/**
 * Find the one account this phone number belongs to, for the chosen account type.
 * Returns null when there is none, more than one, or the account cannot sign in.
 */
async function findResetAccount(
    accountType: PhoneResetAccountType,
    phoneKey: string,
): Promise<ResetAccount | null> {
    if (accountType === "customer") {
        const [row] = await db
            .select({ id: shoppers.id, phone: shoppers.phone })
            .from(shoppers)
            .where(eq(shoppers.phoneNormalized, phoneKey))
            .limit(1);
        return row ? { table: "shopper", id: row.id, phone: row.phone } : null;
    }

    const roleFilter =
        accountType === "owner" ? eq(roles.name, "owner") : ne(roles.name, "owner");

    const rows = await db
        .selectDistinct({
            id: users.id,
            phone: users.phone,
            status: users.status,
            businessId: users.businessId,
        })
        .from(users)
        .innerJoin(userRoles, eq(users.id, userRoles.userId))
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(and(eq(users.phoneNormalized, phoneKey), roleFilter))
        .limit(5);

    // A number shared by several accounts cannot say which one to reset.
    if (rows.length !== 1) return null;
    const user = rows[0];

    if (user.status === "suspended" || user.status === "deactivated") return null;
    // Staff accounts are made active by their manager; anything else cannot sign in anyway.
    if (accountType === "staff" && user.status !== "active") return null;

    return {
        table: "user",
        id: user.id,
        phone: user.phone ?? phoneKey,
        businessId: user.businessId,
    };
}

function sha256(value: string): string {
    return crypto.createHash("sha256").update(value).digest("hex");
}

export interface RequestPhoneResetResult {
    /** Development only, so the flow can be tested without an SMS provider. */
    devCode?: string;
}

/** Step 1: send a reset code by SMS. Silent when no account matches. */
export async function requestPhoneResetCode(
    accountType: PhoneResetAccountType,
    phone: string,
): Promise<RequestPhoneResetResult> {
    const phoneKey = resetPhoneKey(phone);
    if (!phoneKey) return {};

    const account = await findResetAccount(accountType, phoneKey);
    if (!account) {
        await new Promise((res) => setTimeout(res, 150));
        return {};
    }

    const { code, codeHash } = generateOtp();

    await db.insert(passwordResetCodes).values({
        accountType: account.table,
        accountId: account.id,
        codeHash,
        expiresAt: new Date(Date.now() + OTP_TTL * 1000),
    });

    const sms = await sendOtpSms({
        to: normalizeGhanaPhone(account.phone),
        code,
        purpose: "password_reset",
    });
    if (!sms.success) {
        console.error(`[Phone reset] SMS was not sent for a ${accountType} account`);
    }

    // Never hand the code back outside development: that would let anyone reset any account.
    return process.env.NODE_ENV === "development" ? { devCode: code } : {};
}

/** Step 2: check the code. Returns a one-time token for step 3. */
export async function verifyPhoneResetCode(
    accountType: PhoneResetAccountType,
    phone: string,
    code: string,
): Promise<{ resetToken: string }> {
    const invalid = () =>
        new AuthError("INVALID_OTP", "That code is wrong or has expired. Request a new code.");

    const phoneKey = resetPhoneKey(phone);
    if (!phoneKey) throw invalid();

    const account = await findResetAccount(accountType, phoneKey);
    if (!account) throw invalid();

    const [record] = await db
        .select()
        .from(passwordResetCodes)
        .where(
            and(
                eq(passwordResetCodes.accountType, account.table),
                eq(passwordResetCodes.accountId, account.id),
            ),
        )
        .orderBy(desc(passwordResetCodes.createdAt))
        .limit(1);

    if (!record || record.usedAt || record.verifiedAt || new Date() > record.expiresAt) {
        throw invalid();
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
        throw new AuthError(
            "OTP_EXHAUSTED",
            "Too many wrong codes. Request a new code.",
        );
    }

    if (!verifyOtp(code, record.codeHash)) {
        await db
            .update(passwordResetCodes)
            .set({ attempts: record.attempts + 1 })
            .where(eq(passwordResetCodes.id, record.id));
        throw invalid();
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    await db
        .update(passwordResetCodes)
        .set({
            verifiedAt: new Date(),
            resetTokenHash: sha256(resetToken),
            expiresAt: new Date(Date.now() + RESET_TOKEN_TTL * 1000),
        })
        .where(eq(passwordResetCodes.id, record.id));

    return { resetToken };
}

/** Step 3: save the new password. */
export async function completePhoneReset(
    resetToken: string,
    newPasswordPlain: string,
): Promise<void> {
    const token = resetToken.trim();
    const expired = () =>
        new AuthError(
            "INVALID_CREDENTIALS",
            "This reset has expired. Start again and request a new code.",
        );
    if (!token) throw expired();

    const [record] = await db
        .select()
        .from(passwordResetCodes)
        .where(eq(passwordResetCodes.resetTokenHash, sha256(token)))
        .limit(1);

    if (!record || !record.verifiedAt || record.usedAt || new Date() > record.expiresAt) {
        throw expired();
    }

    const passwordHash = await hashPassword(newPasswordPlain);
    const now = new Date();

    await db.transaction(async (tx) => {
        // Claim the token first so a second request with the same token does nothing.
        const claimed = await tx
            .update(passwordResetCodes)
            .set({ usedAt: now })
            .where(
                and(eq(passwordResetCodes.id, record.id), isNull(passwordResetCodes.usedAt)),
            )
            .returning({ usedAt: passwordResetCodes.usedAt });
        if (claimed.length === 0) throw expired();

        if (record.accountType === "shopper") {
            await tx
                .update(shoppers)
                .set({ passwordHash, updatedAt: now })
                .where(eq(shoppers.id, record.accountId));
            return;
        }

        const [user] = await tx
            .update(users)
            .set({ passwordHash, updatedAt: now })
            .where(eq(users.id, record.accountId))
            .returning({ businessId: users.businessId });

        if (user) {
            await tx.insert(auditLogs).values({
                userId: record.accountId,
                businessId: user.businessId,
                action: "password_reset_sms",
                resource: "user",
                resourceId: record.accountId,
                userAgent: "System",
                ipAddress: "System",
            });
        }
    });
}
