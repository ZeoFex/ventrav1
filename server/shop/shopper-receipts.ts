import { desc, eq, isNotNull, and } from "drizzle-orm";
import { db } from "@/server/db";
import { customerOrders } from "@/server/db/schema/customer-orders";
import { sales } from "@/server/db/schema/sales";
import { shopConversations } from "@/server/db/schema/shop-conversations";

export type ShopperReceipt = {
    saleId: string;
    invoiceId: string;
    orderInvoiceId: string;
    shopName: string;
    totalGhs: string;
    itemCount: number;
    createdAt: string;
};

/**
 * Receipts for sales that came from this customer's own online orders.
 * In-store sales matched only by phone are left out: the phone on a customer
 * account is not verified, so matching on it could show someone else's receipts.
 */
export async function listShopperReceipts(shopperId: string): Promise<ShopperReceipt[]> {
    const rows = await db
        .select({
            saleId: sales.id,
            invoiceId: sales.invoiceId,
            orderInvoiceId: shopConversations.invoiceId,
            shopName: shopConversations.shopName,
            totalGhs: sales.totalGhs,
            itemCount: sales.itemCount,
            createdAt: sales.createdAt,
        })
        .from(shopConversations)
        .innerJoin(customerOrders, eq(customerOrders.id, shopConversations.customerOrderId))
        .innerJoin(sales, eq(sales.id, customerOrders.completedSaleId))
        .where(
            and(eq(shopConversations.shopperId, shopperId), isNotNull(customerOrders.completedSaleId)),
        )
        .orderBy(desc(sales.createdAt))
        .limit(200);
    return rows.map((row) => ({
        ...row,
        totalGhs: String(row.totalGhs),
        createdAt: row.createdAt.toISOString(),
    }));
}
