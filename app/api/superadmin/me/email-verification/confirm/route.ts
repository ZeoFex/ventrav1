import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveActiveSuperadminFromRequest } from "@/server/auth/api-request-auth";
import {
    AdminEmailVerificationError,
    confirmAdminVerificationCode,
} from "@/server/auth/superadmin-email-verification";

export const dynamic = "force-dynamic";

const schema = z.object({ code: z.string().trim().regex(/^\d{4,8}$/, "Enter the code from the email") }).strict();

/** POST — confirm the emailed code and mark the admin's email verified. */
export async function POST(req: NextRequest) {
    const actor = await resolveActiveSuperadminFromRequest(req);
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid code" }, { status: 400 });
    }
    try {
        await confirmAdminVerificationCode(actor.id, parsed.data.code);
        return NextResponse.json({ verified: true });
    } catch (err) {
        if (err instanceof AdminEmailVerificationError) {
            return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
        }
        console.error("POST /api/superadmin/me/email-verification/confirm", err);
        return NextResponse.json({ error: "Could not verify the code." }, { status: 500 });
    }
}
