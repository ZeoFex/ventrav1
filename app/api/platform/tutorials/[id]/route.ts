import { type NextRequest, NextResponse } from "next/server";
import { resolveActiveSuperadminFromRequest } from "@/server/auth/api-request-auth";
import { deleteTutorial, updateTutorial } from "@/server/tutorials/tutorial-service";
import { tutorialBody, UUID } from "../schema";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH — edit a guide or publish / unpublish it. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
    const admin = await resolveActiveSuperadminFromRequest(req);
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    const parsed = tutorialBody.partial().safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid guide" }, { status: 400 });
    }
    const item = await updateTutorial(id, parsed.data);
    if (!item) return NextResponse.json({ error: "Guide not found" }, { status: 404 });
    return NextResponse.json({ item });
}

/** DELETE — remove a guide. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
    const admin = await resolveActiveSuperadminFromRequest(req);
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    const ok = await deleteTutorial(id);
    if (!ok) return NextResponse.json({ error: "Guide not found" }, { status: 404 });
    return NextResponse.json({ deleted: true });
}
