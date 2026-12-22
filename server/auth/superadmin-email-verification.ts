/**
 * Email verification for platform admins: proves an admin owns their sign-in email
 * before platform notifications are copied to it.
 */
import { eq } from "drizzle-orm";
import { db } from "../db";
import { superadmins } from "../db/schema/superadmins";
import { generateOtp, verifyOtp } from "./otp-service";
import { sendAdminVerificationEmail } from "./superadmin-emails";

const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

export class AdminEmailVerificationError extends Error {
    constructor(
        public code: "NOT_FOUND" | "ALREADY_VERIFIED" | "COOLDOWN" | "SEND_FAILED" | "NO_CODE" | "EXPIRED" | "TOO_MANY" | "WRONG_CODE",
        message: string,
        public retryAfterSeconds?: number,
    ) {
        super(message);
    }
}

async function loadAdmin(id: string) {
    const [row] = await db
        .select({
            id: superadmins.id,
            email: superadmins.email,
            firstName: superadmins.firstName,
            emailVerifiedAt: superadmins.emailVerifiedAt,
            codeHash: superadmins.emailVerifyCodeHash,
            expiresAt: superadmins.emailVerifyExpiresAt,
            sentAt: superadmins.emailVerifySentAt,
            attempts: superadmins.emailVerifyAttempts,
        })
        .from(superadmins)
        .where(eq(superadmins.id, id))
        .limit(1);
    if (!row) throw new AdminEmailVerificationError("NOT_FOUND", "Admin account not found.");
    return row;
}

/** Email a fresh 6-digit code to the admin's current address. */
export async function sendAdminVerificationCode(adminId: string): Promise<{ email: string }> {
    const admin = await loadAdmin(adminId);
    if (admin.emailVerifiedAt) {
        throw new AdminEmailVerificationError("ALREADY_VERIFIED", "This email is already verified.");
    }
    if (admin.sentAt) {
        const wait = RESEND_COOLDOWN_MS - (Date.now() - admin.sentAt.getTime());
        if (wait > 0) {
            const secs = Math.ceil(wait / 1000);
            throw new AdminEmailVerificationError(
                "COOLDOWN",
                `Please wait ${secs}s before asking for another code.`,
                secs,
            );
        }
    }

    const { code, codeHash } = generateOtp();
    const now = new Date();
    await db
        .update(superadmins)
        .set({
            emailVerifyCodeHash: codeHash,
            emailVerifyExpiresAt: new Date(now.getTime() + CODE_TTL_MS),
            emailVerifySentAt: now,
            emailVerifyAttempts: 0,
            updatedAt: now,
        })
        .where(eq(superadmins.id, adminId));

    const sent = await sendAdminVerificationEmail({ to: admin.email, firstName: admin.firstName, code });
    if (!sent.success) {
        throw new AdminEmailVerificationError(
            "SEND_FAILED",
            "We couldn't send the email. Check the address, or try again in a moment.",
        );
    }
    return { email: admin.email };
}

/** Check a code the admin typed; marks the email verified on success. */
export async function confirmAdminVerificationCode(adminId: string, code: string): Promise<void> {
    const admin = await loadAdmin(adminId);
    if (admin.emailVerifiedAt) return;
    if (!admin.codeHash || !admin.expiresAt) {
        throw new AdminEmailVerificationError("NO_CODE", "Ask for a verification code first.");
    }
    if (admin.expiresAt.getTime() < Date.now()) {
        throw new AdminEmailVerificationError("EXPIRED", "This code has expired. Send a new one.");
    }
    if (admin.attempts >= MAX_ATTEMPTS) {
        throw new AdminEmailVerificationError("TOO_MANY", "Too many wrong tries. Send a new code.");
    }

    if (!verifyOtp(code.trim(), admin.codeHash)) {
        await db
            .update(superadmins)
            .set({ emailVerifyAttempts: admin.attempts + 1 })
            .where(eq(superadmins.id, adminId));
        const left = MAX_ATTEMPTS - admin.attempts - 1;
        throw new AdminEmailVerificationError(
            "WRONG_CODE",
            left > 0 ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong tries. Send a new code.",
        );
    }

    const now = new Date();
    await db
        .update(superadmins)
        .set({
            emailVerifiedAt: now,
            emailVerifyCodeHash: null,
            emailVerifyExpiresAt: null,
            emailVerifyAttempts: 0,
            updatedAt: now,
        })
        .where(eq(superadmins.id, adminId));
}

/** Turn notification emails on or off for this admin. */
export async function setAdminEmailNotifications(adminId: string, enabled: boolean): Promise<void> {
    await db
        .update(superadmins)
        .set({ emailNotifications: enabled, updatedAt: new Date() })
        .where(eq(superadmins.id, adminId));
}
