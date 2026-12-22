import { type NextRequest, NextResponse } from "next/server";
import { gatePlatform, parsePagination } from "@/server/catalog/platform-route-utils";
import { listChatsForAdmin, listShopsWithChats } from "@/server/platform/platform-shop-chats";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET — order chats between shops and their online customers (read-only, for disputes).
 * `?businessId=` narrows to one shop, `?q=` searches invoice, customer, phone and shop name.
 * Shops with chats are included so the admin can browse chats grouped by shop.
 */
export async function GET(req: NextRequest) {
    const gate = await gatePlatform(req);
    if (!gate.ok) return gate.response;

    const { searchParams } = new URL(req.url);
    const { limit, offset } = parsePagination(searchParams);
    const rawBusiness = searchParams.get("businessId");
    const businessId = rawBusiness && UUID.test(rawBusiness) ? rawBusiness : null;
    const q = searchParams.get("q")?.slice(0, 120) ?? null;

    const [shops, chats] = await Promise.all([
        listShopsWithChats(),
        listChatsForAdmin({ businessId, q, limit, offset }),
    ]);
    return NextResponse.json({ shops, ...chats });
}
