import { NextResponse } from "next/server";
import { rateLimitKey } from "@/server/lib/rate-limit";
import { recordTutorialView } from "@/server/tutorials/tutorial-service";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** POST — count one play of a guide. Public, so it is limited per visitor to keep counts honest. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
    const limit = await rateLimitKey(`guides:view:${ip}:${id}`, 3, 60 * 60);
    if (limit.ok) await recordTutorialView(id);
    return NextResponse.json({ ok: true });
}
