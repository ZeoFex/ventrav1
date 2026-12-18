/**
 * POST /api/auth/password-reset/verify-code
 *
 * Checks the SMS code. On success returns a one-time reset token that
 * /api/auth/password-reset/complete accepts.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError } from "@/server/auth/auth-service";
import { verifyPhoneResetCode } from "@/server/auth/phone-password-reset";
import { env } from "@/server/config/env";
import { rateLimitKey } from "@/server/lib/rate-limit";

const schema = z.object({
    accountType: z.enum(["owner", "staff", "customer"]),
    phone: z.string().trim().min(9).max(20),
    code: z.string().trim().regex(/^\d{6}$/, "The code has 6 digits"),
});

export async function POST(req: NextRequest) {
    try {
        const parsed = schema.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json({ error: "Enter the 6-digit code from the SMS" }, { status: 400 });
        }

        const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
        const rl = await rateLimitKey(`auth:reset-sms-verify:${ip}`, 20, env.RATE_LIMIT_AUTH_EMAIL_WINDOW_SEC);
        if (!rl.ok) {
            return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
        }

        const { accountType, phone, code } = parsed.data;
        const { resetToken } = await verifyPhoneResetCode(accountType, phone, code);
        return NextResponse.json({ resetToken });
    } catch (error) {
        if (error instanceof AuthError) {
            const status = error.code === "OTP_EXHAUSTED" ? 429 : 400;
            return NextResponse.json({ error: error.message, code: error.code }, { status });
        }
        console.error("[POST /api/auth/password-reset/verify-code] Error:", error);
        return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
}
