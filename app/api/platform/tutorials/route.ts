import { type NextRequest, NextResponse } from "next/server";
import { resolveActiveSuperadminFromRequest } from "@/server/auth/api-request-auth";
import { createTutorial, listTutorials, TUTORIAL_CATEGORIES } from "@/server/tutorials/tutorial-service";
import { tutorialBody } from "./schema";

export const dynamic = "force-dynamic";

/** GET — every guide (published or not) for the admin Guides tab. */
export async function GET(req: NextRequest) {
    const admin = await resolveActiveSuperadminFromRequest(req);
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const items = await listTutorials({ publishedOnly: false });
    return NextResponse.json({ items, categories: TUTORIAL_CATEGORIES });
}

/** POST — add a guide (uploaded video or YouTube / Vimeo / other link). */
export async function POST(req: NextRequest) {
    const admin = await resolveActiveSuperadminFromRequest(req);
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = tutorialBody.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid guide" }, { status: 400 });
    }
    const item = await createTutorial(parsed.data, admin.id);
    return NextResponse.json({ item }, { status: 201 });
}
