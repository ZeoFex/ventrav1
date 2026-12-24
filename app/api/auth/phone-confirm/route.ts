/**
 * Confirm the signed-in owner's phone number with an SMS code.
 * GET  -> { phone (masked), confirmed, canConfirm, isOwner }
 * POST { action: "send" }            -> sends a code to the saved number
 * POST { action: "verify", code }    -> confirms the phone
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUserAuth } from "@/server/auth/api-request-auth";
import { AuthError } from "@/server/auth/auth-service";
import {
    getPhoneConfirmStatus,
    requestPhoneConfirmCode,
    verifyPhoneConfirmCode,
} from "@/server/auth/phone-confirm";

const bodySchema = z.discriminatedUnion("action", [
    z.object({ action: z.literal("send") }),
    z.object({ action: z.literal("verify"), code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code") }),
]);

const STATUS: Partial<Record<AuthError["code"], number>> = {
    RATE_LIMITED: 429,
    OTP_EXHAUSTED: 429,
    NOT_FOUND: 404,
};

export async function GET(req: NextRequest) {
    const auth = await requireUserAuth(req);
    if (auth instanceof NextResponse) return auth;
    // Only the owner confirms the shop's phone; staff never see the prompt.
    if (auth.payload.role !== "owner") return NextResponse.json({ phone: null, confirmed: false, canConfirm: false, isOwner: false });
    return NextResponse.json({ ...(await getPhoneConfirmStatus(auth.payload.sub)), isOwner: true });
}

export async function POST(req: NextRequest) {
    const auth = await requireUserAuth(req);
    if (auth instanceof NextResponse) return auth;
    if (auth.payload.role !== "owner") {
        return NextResponse.json({ error: "Only the shop owner confirms the shop's phone number." }, { status: 403 });
    }
    const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
        return NextResponse.json({ error: "Enter the 6-digit code from the text message." }, { status: 400 });
    }
    try {
        if (parsed.data.action === "send") {
            const out = await requestPhoneConfirmCode(auth.payload.sub);
            return NextResponse.json({ sent: true, ...out });
        }
        await verifyPhoneConfirmCode(auth.payload.sub, parsed.data.code);
        return NextResponse.json({ confirmed: true });
    } catch (err) {
        if (err instanceof AuthError) {
            return NextResponse.json({ error: err.message, code: err.code }, { status: STATUS[err.code] ?? 400 });
        }
        console.error("[phone-confirm]", err);
        return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
    }
}
