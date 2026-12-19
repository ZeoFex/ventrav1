import { NextResponse } from "next/server";
import { requireUserAuthFromContext } from "@/server/auth/api-request-auth";
import { listBusinessConversations } from "@/server/shop/shop-messages";

export async function GET() {
    const auth = await requireUserAuthFromContext();
    if (auth instanceof NextResponse) return auth;
    try {
        const conversations = await listBusinessConversations(auth.payload.bid);
        return NextResponse.json({ conversations });
    } catch (error) {
        // Most often a database that is missing a newer column (schema not pushed after a deploy).
        console.error("GET /api/dashboard/ecommerce failed:", error);
        return NextResponse.json({ error: "Could not load orders. Please try again shortly." }, { status: 500 });
    }
}
