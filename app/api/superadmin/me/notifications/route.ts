import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveActiveSuperadminFromRequest } from "@/server/auth/api-request-auth";
import { setAdminEmailNotifications } from "@/server/auth/superadmin-email-verification";

export const dynamic = "force-dynamic";

const schema = z.object({ emailNotifications: z.boolean() }).strict();

/** PATCH — turn copies of platform notifications by email on or off. */
export async function PATCH(req: NextRequest) {
    const actor = await resolveActiveSuperadminFromRequest(req);
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

    await setAdminEmailNotifications(actor.id, parsed.data.emailNotifications);
    return NextResponse.json({ emailNotifications: parsed.data.emailNotifications });
}
