import { NextResponse } from "next/server";
import { z } from "zod";
import { hasMinRole, requireUserAuth } from "@/server/auth/api-request-auth";
import { getSupplier } from "@/server/suppliers/supplier-service";
import { recordSupplierPayment } from "@/server/suppliers/supply-service";

const bodySchema = z.object({
    amountGhs: z.number().positive().max(100_000_000),
    paymentMethod: z.string().min(1).max(30),
    orderId: z.string().uuid().optional().nullable(),
    note: z.string().max(200).optional().nullable(),
});

/** Record a payment to a supplier for deliveries already saved (one delivery, or oldest first). */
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
            return NextResponse.json({ error: "Enter an amount and how you paid." }, { status: 400 });
        }
        const supplier = await getSupplier(payload.bid, id);
        if (!supplier) return NextResponse.json({ error: "Not found" }, { status: 404 });
        const result = await recordSupplierPayment({
            businessId: payload.bid,
            supplierId: id,
            amountGhs: parsed.data.amountGhs,
            paymentMethod: parsed.data.paymentMethod,
            orderId: parsed.data.orderId,
            note: parsed.data.note,
            paidByName: typeof payload.name === "string" ? payload.name : null,
        });
        if (!result || result.appliedGhs <= 0) {
            return NextResponse.json({ error: "Nothing is owed to this supplier." }, { status: 409 });
        }
        return NextResponse.json(result);
    } catch (e) {
        console.error("POST /api/suppliers/[id]/payments", e);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
