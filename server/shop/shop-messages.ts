import { and, asc, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { notifications } from "@/server/db/schema/notifications";
import { shopConversations, shopMessages } from "@/server/db/schema/shop-conversations";
import { shopperNotifications } from "@/server/db/schema/shopper-notifications";

export async function listBusinessConversations(businessId: string) {
    const conversations = await db
        .select()
        .from(shopConversations)
        .where(eq(shopConversations.businessId, businessId))
        .orderBy(desc(shopConversations.createdAt));
    const withPreviews = await attachPreviews(conversations);
    const unread = await unreadByConversation(businessId);
    return withPreviews.map((row) => ({ ...row, unreadCount: unread.get(row.id) ?? 0 }));
}

/** Customer messages the shop has not opened yet, per conversation. */
async function unreadByConversation(businessId: string): Promise<Map<string, number>> {
    const rows = await db
        .select({
            conversationId: shopMessages.conversationId,
            count: sql<number>`count(*)::int`,
        })
        .from(shopMessages)
        .innerJoin(shopConversations, eq(shopConversations.id, shopMessages.conversationId))
        .where(
            and(
                eq(shopConversations.businessId, businessId),
                eq(shopMessages.sender, "customer"),
                or(
                    isNull(shopConversations.shopReadAt),
                    gt(shopMessages.createdAt, shopConversations.shopReadAt),
                ),
            ),
        )
        .groupBy(shopMessages.conversationId);
    return new Map(rows.map((row) => [row.conversationId, Number(row.count)]));
}

/**
 * For the sidebar badge: chats with something new from customers.
 * `orders` counts chats the shop has never opened (a new order).
 */
export async function countBusinessUnread(businessId: string): Promise<{
    chats: number;
    messages: number;
    orders: number;
}> {
    const unread = await unreadByConversation(businessId);
    let messages = 0;
    for (const count of unread.values()) messages += count;
    const [neverOpened] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(shopConversations)
        .where(and(eq(shopConversations.businessId, businessId), isNull(shopConversations.shopReadAt)));
    return { chats: unread.size, messages, orders: Number(neverOpened?.count ?? 0) };
}

export async function markConversationReadByShop(conversationId: string) {
    await db
        .update(shopConversations)
        .set({ shopReadAt: new Date() })
        .where(eq(shopConversations.id, conversationId));
}

export async function listShopperConversations(shopperId: string) {
    const conversations = await db
        .select()
        .from(shopConversations)
        .where(eq(shopConversations.shopperId, shopperId))
        .orderBy(desc(shopConversations.createdAt));
    return attachPreviews(conversations);
}

async function attachPreviews<T extends { id: string }>(conversations: T[]) {
    if (conversations.length === 0) return [];
    const previews = await Promise.all(
        conversations.map(async (conversation) => {
            const [latest] = await db
                .select({
                    body: shopMessages.body,
                    createdAt: shopMessages.createdAt,
                    sender: shopMessages.sender,
                })
                .from(shopMessages)
                .where(eq(shopMessages.conversationId, conversation.id))
                .orderBy(desc(shopMessages.createdAt))
                .limit(1);
            return {
                ...conversation,
                lastMessage: latest?.body ?? "",
                lastMessageAt: latest?.createdAt ?? null,
                lastSender: latest?.sender ?? null,
            };
        }),
    );
    return previews.sort((a, b) => {
        const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return bTime - aTime;
    });
}

export async function listMessages(conversationId: string) {
    return db
        .select()
        .from(shopMessages)
        .where(eq(shopMessages.conversationId, conversationId))
        .orderBy(asc(shopMessages.createdAt));
}

export async function sendShopMessage(input: {
    conversationId: string;
    businessId: string;
    sender: "shop" | "customer";
    senderName: string;
    body: string;
}) {
    const body = input.body.trim();
    if (!body) throw new Error("Write a message first");
    if (body.length > 2000) throw new Error("Message is too long");

    const [conversation] = await db
        .select()
        .from(shopConversations)
        .where(
            and(
                eq(shopConversations.id, input.conversationId),
                eq(shopConversations.businessId, input.businessId),
            ),
        )
        .limit(1);
    if (!conversation) throw new Error("Conversation not found");

    const [message] = await db
        .insert(shopMessages)
        .values({
            conversationId: conversation.id,
            sender: input.sender,
            senderName: input.senderName,
            body,
        })
        .returning();

    if (input.sender === "customer") {
        await db.insert(notifications).values({
            businessId: conversation.businessId,
            branchId: conversation.branchId,
            title: "New shop message",
            body: `${conversation.customerName} (${conversation.customerPhone}): ${body.slice(0, 180)}`,
            icon: "info",
        });
    }

    if (input.sender === "shop") {
        await db.insert(shopperNotifications).values({
            shopperId: conversation.shopperId,
            title: `Message from ${conversation.shopName}`,
            body: body.slice(0, 180),
            href: "/customer?tab=messages",
        });
    }

    return message;
}

/** Tell the customer in their order chat that the shop has sold the order. */
export async function notifyOnlineOrderSold(input: {
    businessId: string;
    customerOrderId: string;
    saleInvoiceId: string;
    senderName: string;
}) {
    const [conversation] = await db
        .select({ id: shopConversations.id, invoiceId: shopConversations.invoiceId })
        .from(shopConversations)
        .where(
            and(
                eq(shopConversations.businessId, input.businessId),
                eq(shopConversations.customerOrderId, input.customerOrderId),
            ),
        )
        .limit(1);
    if (!conversation) return;
    await sendShopMessage({
        conversationId: conversation.id,
        businessId: input.businessId,
        sender: "shop",
        senderName: input.senderName,
        body: `Order ${conversation.invoiceId} is complete. Your receipt is ${input.saleInvoiceId}, saved under Receipts in your account. Thank you!`,
    });
    await markConversationReadByShop(conversation.id);
}
