import { NextResponse } from "next/server";
import { getShopperFromCookies } from "@/server/shop/shopper-auth";
import { listShopperReceipts } from "@/server/shop/shopper-receipts";

export const dynamic = "force-dynamic";

export async function GET() {
    const session = await getShopperFromCookies();
    if (!session) return NextResponse.json({ error: "Sign in again" }, { status: 401 });
    const receipts = await listShopperReceipts(session.id);
    return NextResponse.json({ receipts });
}
