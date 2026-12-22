import { type NextRequest, NextResponse } from "next/server";
import { resolveActiveSuperadminFromRequest } from "@/server/auth/api-request-auth";
import {
    AdminEmailVerificationError,
    sendAdminVerificationCode,
} from "@/server/auth/superadmin-email-verification";

export const dynamic = "force-dynamic";

/** POST — email a verification code to the signed-in admin's address. */
export async function POST(req: NextRequest) {
    const actor = await resolveActiveSuperadminFromRequest(req);
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    try {
        const { email } = await sendAdminVerificationCode(actor.id);
        return NextResponse.json({ sent: true, email });
    } catch (err) {
        if (err instanceof AdminEmailVerificationError) {
            const status = err.code === "COOLDOWN" ? 429 : err.code === "SEND_FAILED" ? 502 : 400;
            return NextResponse.json(
                { error: err.message, code: err.code, retryAfterSeconds: err.retryAfterSeconds },
                { status },
            );
        }
        console.error("POST /api/superadmin/me/email-verification", err);
        return NextResponse.json({ error: "Could not send the code." }, { status: 500 });
    }
}
