/**
 * POST /api/auth/password-reset/send-code
 *
 * Forgot password by phone: sends a 6-digit code by SMS to the number on the
 * account. Same answer whether or not the account exists.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requestPhoneResetCode, resetPhoneKey } from "@/server/auth/phone-password-reset";
import { env } from "@/server/config/env";
import { rateLimitKey } from "@/server/lib/rate-limit";

const schema = z.object({
    accountType: z.enum(["owner", "staff", "customer"]),
    phone: z.string().trim().min(9).max(20),
});

export async function POST(req: NextRequest) {
    try {
        const parsed = schema.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json({ error: "Enter the phone number on your account" }, { status: 400 });
        }

        const phoneKey = resetPhoneKey(parsed.data.phone);
        if (!phoneKey) {
            return NextResponse.json({ error: "Enter a Ghana phone number, e.g. 0244123456" }, { status: 400 });
        }

        const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
        const window = env.RATE_LIMIT_AUTH_EMAIL_WINDOW_SEC;
        const [byIp, byPhone] = await Promise.all([
            rateLimitKey(`auth:reset-sms:ip:${ip}`, 10, window),
            rateLimitKey(`auth:reset-sms:phone:${phoneKey}`, 5, window),
        ]);
        if (!byIp.ok || !byPhone.ok) {
            return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
        }

        const result = await requestPhoneResetCode(parsed.data.accountType, parsed.data.phone);

        return NextResponse.json({
            message: "If an account uses this number, a code has been sent by SMS.",
            ...(result.devCode ? { _devCode: result.devCode } : {}),
        });
    } catch (error) {
        console.error("[POST /api/auth/password-reset/send-code] Error:", error);
        return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
}
