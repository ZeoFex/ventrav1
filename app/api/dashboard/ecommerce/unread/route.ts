import { NextResponse } from "next/server";
import { requireUserAuthFromContext } from "@/server/auth/api-request-auth";
import { countBusinessUnread } from "@/server/shop/shop-messages";

export const dynamic = "force-dynamic";

/** Counts for the Ecommerce orders badge in the sidebar. */
export async function GET() {
    const auth = await requireUserAuthFromContext();
    if (auth instanceof NextResponse) return auth;
    const counts = await countBusinessUnread(auth.payload.bid);
    return NextResponse.json(counts);
}
