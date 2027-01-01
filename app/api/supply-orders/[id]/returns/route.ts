import { NextResponse } from "next/server";
import { z } from "zod";
import { hasMinRole, requireUserAuth } from "@/server/auth/api-request-auth";
import { returnSupplyItems } from "@/server/suppliers/supply-service";

const bodySchema = z.object({
    items: z
        .array(z.object({ lineId: z.string().uuid(), quantity: z.number().int().positive() }))
        .min(1)
        .max(200),
    reason: z.string().trim().min(3).max(200),
});

/** Send part of a recorded delivery back to the supplier. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const auth = await requireUserAuth(req);
        if (auth instanceof NextResponse) return auth;
        const { payload } = auth;
        if (!hasMinRole(payload, "manager")) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        const { id } = await params;
        const parsed = bodySchema.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json({ error: "Choose the items to return and say why." }, { status: 400 });
        }
        const result = await returnSupplyItems({
            businessId: payload.bid,
            orderId: id,
            items: parsed.data.items,
            reason: parsed.data.reason,
            byName: typeof payload.name === "string" ? payload.name : null,
        });
        if (!result) return NextResponse.json({ error: "Not found" }, { status: 404 });
        if ("error" in result) return NextResponse.json({ error: result.error }, { status: 422 });
        return NextResponse.json(result);
    } catch (e) {
        console.error("POST /api/supply-orders/[id]/returns", e);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
