import { type NextRequest, NextResponse } from "next/server";
import { gatePlatform } from "@/server/catalog/platform-route-utils";
import { getChatTranscript } from "@/server/platform/platform-shop-chats";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** GET — full transcript of one shop ↔ customer order chat. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
    const gate = await gatePlatform(req);
    if (!gate.ok) return gate.response;

    const { id } = await ctx.params;
    if (!UUID.test(id)) {
        return NextResponse.json({ error: "Invalid chat id" }, { status: 400 });
    }
    const transcript = await getChatTranscript(id);
    if (!transcript) {
        return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }
    return NextResponse.json(transcript);
}
