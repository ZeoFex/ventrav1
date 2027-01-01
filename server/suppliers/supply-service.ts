import { eq, and, desc, sql } from "drizzle-orm";
import { db } from "../db";
import { supplyOrders, supplyOrderLines } from "../db/schema/suppliers";
import { products } from "../db/schema/products";
import { invalidatePosBusinessCaches } from "../pos/pos-service";

export async function getSupplierOutstandingGhs(businessId: string, supplierId: string): Promise<number> {
    const [row] = await db
        .select({
            owed: sql<string>`COALESCE(SUM((${supplyOrders.totalCostGhs}::numeric) - (${supplyOrders.amountPaidGhs}::numeric)), 0)`,
        })
        .from(supplyOrders)
        .where(
            and(eq(supplyOrders.businessId, businessId), eq(supplyOrders.supplierId, supplierId)),
        );
    return Number(row?.owed ?? 0);
}

export type SupplyLineInput = {
    productId: string | null;
    productName: string;
    categoryName?: string | null;
    cartons: number;
    itemsPerCarton: number;
    quantityTotal: number;
    unitCostGhs: number;
    lineTotalGhs: number;
    batchNo?: string | null;
    expiryDate?: string | null;
    notes?: string | null;
};

function derivePaymentStatus(total: number, paid: number): "unpaid" | "partial" | "paid" {
    if (paid <= 0) return "unpaid";
    if (paid + 0.009 >= total) return "paid";
    return "partial";
}

/**
 * Create a supply (GRN): persist order + lines and increase product stock in one transaction.
 * Idempotent when idempotencyKey is set and matches an existing order for the business.
 */
export async function createSupplyOrder(input: {
    businessId: string;
    branchId?: string | null;
    supplierId: string;
    reference: string;
    amountPaidGhs: number;
    notes?: string | null;
    paymentMethod?: string | null;
    idempotencyKey?: string | null;
    lines: SupplyLineInput[];
}) {
    const lines = input.lines.filter((l) => l.quantityTotal > 0);
    if (lines.length === 0) throw new Error("EMPTY_LINES");

    const totalCost = lines.reduce((s, l) => s + l.lineTotalGhs, 0);
    const totalUnitsSupplied = lines.reduce((s, l) => s + Math.floor(l.quantityTotal), 0);
    const paid = Math.max(0, input.amountPaidGhs);
    const paymentStatus = derivePaymentStatus(totalCost, paid);

    const result = await db.transaction(async (tx) => {
        if (input.idempotencyKey?.trim()) {
            const [dup] = await tx
                .select({ id: supplyOrders.id })
                .from(supplyOrders)
                .where(
                    and(
                        eq(supplyOrders.businessId, input.businessId),
                        eq(supplyOrders.idempotencyKey, input.idempotencyKey.trim()),
                    ),
                )
                .limit(1);
            if (dup) {
                return { orderId: dup.id, idempotent: true as const };
            }
        }

        const [order] = await tx
            .insert(supplyOrders)
            .values({
                businessId: input.businessId,
                branchId: input.branchId ?? null,
                supplierId: input.supplierId,
                reference: input.reference.trim().slice(0, 80),
                paymentStatus,
                amountPaidGhs: String(paid),
                totalCostGhs: String(totalCost),
                totalLineItems: lines.length,
                totalUnitsSupplied,
                notes: input.notes?.trim() || null,
                paymentMethod: input.paymentMethod?.trim().slice(0, 30) || null,
                idempotencyKey: input.idempotencyKey?.trim() || null,
            })
            .returning({ id: supplyOrders.id });

        if (!order) throw new Error("ORDER_INSERT_FAILED");

        await tx.insert(supplyOrderLines).values(
            lines.map((l) => ({
                supplyOrderId: order.id,
                productId: l.productId,
                productName: l.productName.slice(0, 255),
                categoryName: l.categoryName?.slice(0, 100) || null,
                cartons: Math.max(0, Math.floor(l.cartons)),
                itemsPerCarton: Math.max(1, Math.floor(l.itemsPerCarton)),
                quantityTotal: Math.floor(l.quantityTotal),
                unitCostGhs: String(l.unitCostGhs),
                lineTotalGhs: String(l.lineTotalGhs),
                batchNo: l.batchNo?.slice(0, 80) || null,
                expiryDate: l.expiryDate ? l.expiryDate.slice(0, 10) : null,
                notes: l.notes?.trim() || null,
            })),
        );

        for (const l of lines) {
            if (!l.productId) continue;
            await tx
                .update(products)
                .set({
                    stock: sql`${products.stock} + ${Math.floor(l.quantityTotal)}`,
                    updatedAt: new Date(),
                })
                .where(and(eq(products.id, l.productId), eq(products.businessId, input.businessId)));
        }

        return { orderId: order.id, idempotent: false as const };
    });

    if (!result.idempotent) {
        await invalidatePosBusinessCaches(input.businessId, input.branchId);
    }

    return result;
}

export async function listSupplyOrdersForSupplier(
    businessId: string,
    supplierId: string,
    limit = 50,
) {
    return db
        .select()
        .from(supplyOrders)
        .where(and(eq(supplyOrders.businessId, businessId), eq(supplyOrders.supplierId, supplierId)))
        .orderBy(desc(supplyOrders.orderedAt))
        .limit(limit);
}

export async function getSupplyOrderDetail(businessId: string, orderId: string) {
    const [order] = await db
        .select()
        .from(supplyOrders)
        .where(and(eq(supplyOrders.id, orderId), eq(supplyOrders.businessId, businessId)))
        .limit(1);

    if (!order) return null;

    const lines = await db
        .select()
        .from(supplyOrderLines)
        .where(eq(supplyOrderLines.supplyOrderId, orderId));

    return { order, lines };
}

/**
 * Delete a recorded supply (GRN): reverse catalog stock that was added, then remove the order and lines.
 */
export async function deleteSupplyOrder(businessId: string, orderId: string): Promise<boolean> {
    const result = await db.transaction(async (tx) => {
        const [order] = await tx
            .select({
                id: supplyOrders.id,
                branchId: supplyOrders.branchId,
            })
            .from(supplyOrders)
            .where(and(eq(supplyOrders.id, orderId), eq(supplyOrders.businessId, businessId)))
            .limit(1);

        if (!order) return null;

        const lines = await tx
            .select({
                productId: supplyOrderLines.productId,
                quantityTotal: supplyOrderLines.quantityTotal,
            })
            .from(supplyOrderLines)
            .where(eq(supplyOrderLines.supplyOrderId, orderId));

        for (const l of lines) {
            if (!l.productId) continue;
            const qty = Math.floor(l.quantityTotal);
            if (qty <= 0) continue;
            await tx
                .update(products)
                .set({
                    stock: sql`GREATEST(0, ${products.stock} - ${qty})`,
                    updatedAt: new Date(),
                })
                .where(and(eq(products.id, l.productId), eq(products.businessId, businessId)));
        }

        await tx.delete(supplyOrders).where(eq(supplyOrders.id, orderId));

        return { branchId: order.branchId };
    });

    if (!result) return false;
    await invalidatePosBusinessCaches(businessId, result.branchId);
    return true;
}

export type SupplierPaymentResult = {
    /** What was actually applied (never more than what was owed). */
    appliedGhs: number;
    /** Deliveries that received part of the payment, oldest first. */
    orders: { id: string; appliedGhs: number; status: "partial" | "paid" }[];
    outstandingGhs: number;
};

/**
 * Record money paid to a supplier after the delivery was saved.
 * With `orderId` the payment goes to that delivery only; without it, it clears the oldest unpaid deliveries first.
 * Each touched delivery gets a dated line in its notes, so the history shows when and how it was paid.
 */
export async function recordSupplierPayment(input: {
    businessId: string;
    supplierId: string;
    amountGhs: number;
    paymentMethod: string;
    orderId?: string | null;
    note?: string | null;
    paidByName?: string | null;
}): Promise<SupplierPaymentResult | null> {
    const amount = Math.round(Math.max(0, input.amountGhs) * 100) / 100;
    if (amount <= 0) return null;

    return db.transaction(async (tx) => {
        const conds = [
            eq(supplyOrders.businessId, input.businessId),
            eq(supplyOrders.supplierId, input.supplierId),
            sql`(${supplyOrders.totalCostGhs}::numeric) > (${supplyOrders.amountPaidGhs}::numeric)`,
        ];
        if (input.orderId) conds.push(eq(supplyOrders.id, input.orderId));
        const open = await tx
            .select({
                id: supplyOrders.id,
                total: supplyOrders.totalCostGhs,
                paid: supplyOrders.amountPaidGhs,
                notes: supplyOrders.notes,
            })
            .from(supplyOrders)
            .where(and(...conds))
            .orderBy(supplyOrders.createdAt)
            .for("update");

        let left = amount;
        const touched: SupplierPaymentResult["orders"] = [];
        const day = new Date().toISOString().slice(0, 10);
        const method = input.paymentMethod.trim().slice(0, 30) || "cash";
        for (const o of open) {
            if (left <= 0) break;
            const owed = Math.round((Number(o.total) - Number(o.paid)) * 100) / 100;
            if (owed <= 0) continue;
            const apply = Math.min(owed, left);
            left = Math.round((left - apply) * 100) / 100;
            const newPaid = Math.round((Number(o.paid) + apply) * 100) / 100;
            const status = newPaid >= Number(o.total) - 0.005 ? "paid" : "partial";
            const line = `${day}: paid GHS ${apply.toFixed(2)} by ${method}${input.paidByName ? ` (${input.paidByName})` : ""}${input.note?.trim() ? `. ${input.note.trim().slice(0, 200)}` : ""}`;
            await tx
                .update(supplyOrders)
                .set({
                    amountPaidGhs: String(newPaid),
                    paymentStatus: status,
                    notes: o.notes ? `${o.notes}\n${line}` : line,
                    updatedAt: new Date(),
                })
                .where(eq(supplyOrders.id, o.id));
            touched.push({ id: o.id, appliedGhs: apply, status });
        }

        const appliedGhs = Math.round((amount - left) * 100) / 100;
        const [row] = await tx
            .select({
                owed: sql<string>`COALESCE(SUM((${supplyOrders.totalCostGhs}::numeric) - (${supplyOrders.amountPaidGhs}::numeric)), 0)`,
            })
            .from(supplyOrders)
            .where(and(eq(supplyOrders.businessId, input.businessId), eq(supplyOrders.supplierId, input.supplierId)));
        return { appliedGhs, orders: touched, outstandingGhs: Number(row?.owed ?? 0) };
    });
}

export type SupplyReturnResult = {
    returnedUnits: number;
    returnedValueGhs: number;
    /** What you still owe on this delivery (negative: the supplier owes you money back). */
    balanceGhs: number;
};

/**
 * Send part of a delivery back to the supplier (faulty, wrong or extra goods).
 * Lowers the delivered quantities, takes the items out of stock, and lowers the delivery's cost,
 * so what you owe the supplier goes down. A dated line in the delivery notes keeps the record.
 */
export async function returnSupplyItems(input: {
    businessId: string;
    orderId: string;
    items: { lineId: string; quantity: number }[];
    reason: string;
    byName?: string | null;
}): Promise<SupplyReturnResult | { error: string } | null> {
    const wanted = input.items.filter((i) => Number.isInteger(i.quantity) && i.quantity > 0);
    if (!wanted.length) return { error: "Choose at least one item to return." };

    type TxOut = { error: string } | { branchId: string | null; out: SupplyReturnResult } | null;
    const result: TxOut = await db.transaction(async (tx): Promise<TxOut> => {
        const [order] = await tx
            .select()
            .from(supplyOrders)
            .where(and(eq(supplyOrders.id, input.orderId), eq(supplyOrders.businessId, input.businessId)))
            .limit(1)
            .for("update");
        if (!order) return null;

        const lines = await tx
            .select()
            .from(supplyOrderLines)
            .where(eq(supplyOrderLines.supplyOrderId, order.id));

        let units = 0;
        let value = 0;
        const parts: string[] = [];
        for (const w of wanted) {
            const line = lines.find((l) => l.id === w.lineId);
            if (!line) return { error: "One of the items is not on this delivery." };
            if (w.quantity > line.quantityTotal) {
                return { error: `Only ${line.quantityTotal} of ${line.productName} are left on this delivery.` };
            }
            const lineValue = Math.round(w.quantity * Number(line.unitCostGhs) * 100) / 100;
            const newQty = line.quantityTotal - w.quantity;
            const newLineTotal = Math.max(0, Math.round((Number(line.lineTotalGhs) - lineValue) * 100) / 100);
            const perCarton = Math.max(1, line.itemsPerCarton);
            await tx
                .update(supplyOrderLines)
                .set({
                    quantityTotal: newQty,
                    cartons: Math.floor(newQty / perCarton),
                    lineTotalGhs: String(newQty === 0 ? 0 : newLineTotal),
                })
                .where(eq(supplyOrderLines.id, line.id));
            if (line.productId) {
                await tx
                    .update(products)
                    .set({ stock: sql`GREATEST(0, ${products.stock} - ${w.quantity})`, updatedAt: new Date() })
                    .where(and(eq(products.id, line.productId), eq(products.businessId, input.businessId)));
            }
            units += w.quantity;
            value += lineValue;
            parts.push(`${w.quantity} x ${line.productName}`);
        }
        value = Math.round(value * 100) / 100;

        const newTotal = Math.max(0, Math.round((Number(order.totalCostGhs) - value) * 100) / 100);
        const paid = Number(order.amountPaidGhs);
        const day = new Date().toISOString().slice(0, 10);
        const note = `${day}: returned ${parts.join(", ")} (GHS ${value.toFixed(2)})${input.byName ? ` by ${input.byName}` : ""}. Reason: ${input.reason.trim().slice(0, 200)}`;
        await tx
            .update(supplyOrders)
            .set({
                totalCostGhs: String(newTotal),
                totalUnitsSupplied: Math.max(0, order.totalUnitsSupplied - units),
                paymentStatus: derivePaymentStatus(newTotal, paid),
                notes: order.notes ? `${order.notes}\n${note}` : note,
                updatedAt: new Date(),
            })
            .where(eq(supplyOrders.id, order.id));

        return {
            branchId: order.branchId,
            out: { returnedUnits: units, returnedValueGhs: value, balanceGhs: Math.round((newTotal - paid) * 100) / 100 },
        };
    });

    if (!result) return null;
    if ("error" in result) return result;
    await invalidatePosBusinessCaches(input.businessId, result.branchId);
    return result.out;
}
