import { and, eq, inArray, like } from "drizzle-orm";
import { db } from "@/server/db";
import { customerOrders } from "@/server/db/schema/customer-orders";
import { customers } from "@/server/db/schema/customers";
import { shopConversations } from "@/server/db/schema/shop-conversations";
import { shoppers } from "@/server/db/schema/shoppers";

/** "Customer 1234": the placeholder used before customers could choose a name. */
export function placeholderCustomerName(phone: string): string {
    const digits = phone.replace(/\D/g, "");
    return digits ? `Customer ${digits.slice(-4)}` : "Customer";
}

/** The name to show and print for a shopper: their chosen name, or the placeholder. */
export function shopperDisplayName(shopper: { name?: string | null; phone: string }): string {
    const chosen = shopper.name?.trim();
    return chosen || placeholderCustomerName(shopper.phone);
}

/**
 * A customer changed their account name: update their order chats, and the
 * shop customer records that were created for them with the placeholder name.
 * Names a shop typed in by hand are left alone.
 */
export async function renameShopperEverywhere(shopperId: string, name: string) {
    const [shopper] = await db
        .select({ id: shoppers.id })
        .from(shoppers)
        .where(eq(shoppers.id, shopperId))
        .limit(1);
    if (!shopper) return;

    // Only customer records that came from this shopper's own online orders.
    const linked = await db
        .selectDistinct({ customerId: customerOrders.customerId })
        .from(customerOrders)
        .innerJoin(shopConversations, eq(shopConversations.customerOrderId, customerOrders.id))
        .where(eq(shopConversations.shopperId, shopperId));
    const customerIds = linked.map((row) => row.customerId);

    await db
        .update(shopConversations)
        .set({ customerName: name })
        .where(eq(shopConversations.shopperId, shopperId));

    if (customerIds.length === 0) return;
    await db
        .update(customers)
        .set({ name })
        .where(and(inArray(customers.id, customerIds), like(customers.name, "Customer %")));
}
