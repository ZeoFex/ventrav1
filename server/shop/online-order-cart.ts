import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { customerOrderLines, customerOrders } from "@/server/db/schema/customer-orders";
import { customers } from "@/server/db/schema/customers";
import { releaseReservationForLines } from "@/server/customer-orders/customer-order-service";
import { invalidatePosBusinessCaches } from "@/server/pos/pos-service";

export type OnlineOrderForCart = {
    orderId: string;
    invoiceId: string;
    status: string;
    amountPaidGhs: number;
    totalGhs: number;
    completedSaleId: string | null;
    customer: {
        id: string;
        name: string;
        phone: string;
        email: string | null;
        status: string;
        createdAt: string;
    } | null;
    lines: {
        productId: string | null;
        variationId: string | null;
        productName: string;
        quantity: number;
        unitPriceGhs: number;
    }[];
};

/** An online order with what the till needs to fill the sale cart. */
export async function getOnlineOrderForCart(
    businessId: string,
    orderId: string,
): Promise<OnlineOrderForCart | null> {
    const [order] = await db
        .select()
        .from(customerOrders)
        .where(and(eq(customerOrders.id, orderId), eq(customerOrders.businessId, businessId)))
        .limit(1);
    if (!order) return null;

    const [lines, [customer]] = await Promise.all([
        db
            .select({
                productId: customerOrderLines.productId,
                variationId: customerOrderLines.variationId,
                productName: customerOrderLines.productName,
                quantity: customerOrderLines.quantity,
                unitPriceGhs: customerOrderLines.unitPriceGhs,
            })
            .from(customerOrderLines)
            .where(eq(customerOrderLines.customerOrderId, order.id)),
        db
            .select({
                id: customers.id,
                name: customers.name,
                phone: customers.phone,
                email: customers.email,
                status: customers.status,
                createdAt: customers.createdAt,
            })
            .from(customers)
            .where(and(eq(customers.id, order.customerId), eq(customers.businessId, businessId)))
            .limit(1),
    ]);

    return {
        orderId: order.id,
        invoiceId: order.invoiceId,
        status: order.status,
        amountPaidGhs: Number(order.amountPaidGhs),
        totalGhs: Number(order.totalGhs),
        completedSaleId: order.completedSaleId,
        customer: customer
            ? {
                  ...customer,
                  status: String(customer.status),
                  createdAt: customer.createdAt.toISOString(),
              }
            : null,
        lines: lines.map((line) => ({ ...line, unitPriceGhs: Number(line.unitPriceGhs) })),
    };
}

/**
 * After the till sells an online order, close that order against the sale so
 * it does not stay open (and is not sold twice). Only an unpaid open order is
 * closed; a layaway with deposits keeps its own pickup flow.
 */
export async function closeOnlineOrderWithSale(
    businessId: string,
    orderId: string,
    saleId: string,
): Promise<boolean> {
    const closed = await db.transaction(async (tx) => {
        const updated = await tx
            .update(customerOrders)
            .set({ status: "completed", completedSaleId: saleId, updatedAt: new Date() })
            .where(
                and(
                    eq(customerOrders.id, orderId),
                    eq(customerOrders.businessId, businessId),
                    eq(customerOrders.status, "open"),
                    eq(customerOrders.amountPaidGhs, "0"),
                ),
            )
            .returning({ id: customerOrders.id, branchId: customerOrders.branchId });
        if (updated.length === 0) return null;

        // The order held stock aside when it was placed; the sale has now taken it.
        const lines = await tx
            .select({
                productId: customerOrderLines.productId,
                variationId: customerOrderLines.variationId,
                quantity: customerOrderLines.quantity,
            })
            .from(customerOrderLines)
            .where(eq(customerOrderLines.customerOrderId, orderId));
        await releaseReservationForLines(tx, businessId, lines);
        return { branchId: updated[0]!.branchId };
    });
    if (!closed) return false;
    await invalidatePosBusinessCaches(businessId, closed.branchId);
    if (closed.branchId) await invalidatePosBusinessCaches(businessId, null);
    return true;
}
