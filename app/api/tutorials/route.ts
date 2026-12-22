import { NextResponse } from "next/server";
import { listTutorials, TUTORIAL_CATEGORIES } from "@/server/tutorials/tutorial-service";

export const dynamic = "force-dynamic";

/** GET — published VentraPOS video guides. Public: anyone can watch, no account needed. */
export async function GET() {
    const items = await listTutorials({ publishedOnly: true });
    return NextResponse.json({ items, categories: TUTORIAL_CATEGORIES });
}
