import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveActiveSuperadminFromRequest } from "@/server/auth/api-request-auth";
import { moveTutorial } from "@/server/tutorials/tutorial-service";
import { UUID } from "../../schema";

export const dynamic = "force-dynamic";

/** POST — move a guide up or down in the order shops see. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const admin = await resolveActiveSuperadminFromRequest(req);
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    const parsed = z.object({ direction: z.enum(["up", "down"]) }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid direction" }, { status: 400 });
    await moveTutorial(id, parsed.data.direction);
    return NextResponse.json({ moved: true });
}
