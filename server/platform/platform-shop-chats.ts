import { and, asc, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/server/db";
import { customerOrders } from "@/server/db/schema/customer-orders";
import { shopConversations, shopMessages } from "@/server/db/schema/shop-conversations";

/**
 * Read-only view of shop ↔ customer order chats for platform admins, kept as a record
 * that can be pulled up as evidence when a shop and a customer disagree about an order.
 */

export type AdminChatShop = {
    businessId: string;
    shopName: string;
    conversationCount: number;
    messageCount: number;
    lastMessageAt: string | null;
};

export type AdminChatSummary = {
    id: string;
    businessId: string;
    shopName: string;
    invoiceId: string;
    customerName: string;
    customerPhone: string;
    customerRegion: string;
    totalGhs: string;
    orderStatus: string | null;
    createdAt: string;
    messageCount: number;
    lastMessageAt: string | null;
    lastMessage: string | null;
    lastSender: string | null;
};

export type AdminChatMessage = {
    id: string;
    sender: string;
    senderName: string;
    body: string;
    createdAt: string;
};

const iso = (d: Date | string | null | undefined) =>
    d == null ? null : d instanceof Date ? d.toISOString() : new Date(d).toISOString();

/** Every shop that has at least one order chat, busiest-most-recent first. */
export async function listShopsWithChats(): Promise<AdminChatShop[]> {
    const rows = await db
        .select({
            businessId: shopConversations.businessId,
            shopName: sql<string>`max(${shopConversations.shopName})`,
            conversationCount: sql<number>`count(distinct ${shopConversations.id})::int`,
            messageCount: sql<number>`count(${shopMessages.id})::int`,
            lastMessageAt: sql<Date | null>`max(${shopMessages.createdAt})`,
        })
        .from(shopConversations)
        .leftJoin(shopMessages, eq(shopMessages.conversationId, shopConversations.id))
        .groupBy(shopConversations.businessId)
        .orderBy(sql`max(${shopMessages.createdAt}) desc nulls last`);

    return rows.map((r) => ({
        businessId: r.businessId,
        shopName: r.shopName,
        conversationCount: Number(r.conversationCount),
        messageCount: Number(r.messageCount),
        lastMessageAt: iso(r.lastMessageAt),
    }));
}

/** Order chats, newest activity first, optionally for one shop and/or matching a search. */
export async function listChatsForAdmin(input: {
    businessId?: string | null;
    q?: string | null;
    limit: number;
    offset: number;
}): Promise<{ items: AdminChatSummary[]; total: number }> {
    const filters: SQL[] = [];
    if (input.businessId) filters.push(eq(shopConversations.businessId, input.businessId));
    const q = input.q?.trim();
    if (q) {
        const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
        filters.push(
            or(
                ilike(shopConversations.invoiceId, like),
                ilike(shopConversations.customerName, like),
                ilike(shopConversations.customerPhone, like),
                ilike(shopConversations.shopName, like),
            )!,
        );
    }
    const where = filters.length ? and(...filters) : undefined;

    const lastAt = sql<Date | null>`(select max(m.created_at) from shop_messages m where m.conversation_id = ${shopConversations.id})`;

    const [rows, [countRow]] = await Promise.all([
        db
            .select({
                id: shopConversations.id,
                businessId: shopConversations.businessId,
                shopName: shopConversations.shopName,
                invoiceId: shopConversations.invoiceId,
                customerName: shopConversations.customerName,
                customerPhone: shopConversations.customerPhone,
                customerRegion: shopConversations.customerRegion,
                totalGhs: shopConversations.totalGhs,
                orderStatus: customerOrders.status,
                createdAt: shopConversations.createdAt,
                messageCount: sql<number>`(select count(*)::int from shop_messages m where m.conversation_id = ${shopConversations.id})`,
                lastMessageAt: lastAt,
            })
            .from(shopConversations)
            .leftJoin(customerOrders, eq(customerOrders.id, shopConversations.customerOrderId))
            .where(where)
            .orderBy(sql`${lastAt} desc nulls last`, desc(shopConversations.createdAt))
            .limit(input.limit)
            .offset(input.offset),
        db
            .select({ count: sql<number>`count(*)::int` })
            .from(shopConversations)
            .where(where),
    ]);

    const latest = await latestMessages(rows.map((r) => r.id));

    return {
        total: Number(countRow?.count ?? 0),
        items: rows.map((r) => ({
            ...r,
            createdAt: iso(r.createdAt)!,
            messageCount: Number(r.messageCount),
            lastMessageAt: iso(r.lastMessageAt),
            lastMessage: latest.get(r.id)?.body ?? null,
            lastSender: latest.get(r.id)?.sender ?? null,
        })),
    };
}

async function latestMessages(ids: string[]) {
    const map = new Map<string, { body: string; sender: string }>();
    if (ids.length === 0) return map;
    const rows = await db
        .selectDistinctOn([shopMessages.conversationId], {
            conversationId: shopMessages.conversationId,
            body: shopMessages.body,
            sender: shopMessages.sender,
        })
        .from(shopMessages)
        .where(inArray(shopMessages.conversationId, ids))
        .orderBy(shopMessages.conversationId, desc(shopMessages.createdAt));
    for (const r of rows) map.set(r.conversationId, { body: r.body, sender: r.sender });
    return map;
}

/** One chat with every message in the order it was sent. */
export async function getChatTranscript(conversationId: string) {
    const [row] = await db
        .select({
            id: shopConversations.id,
            businessId: shopConversations.businessId,
            shopName: shopConversations.shopName,
            invoiceId: shopConversations.invoiceId,
            customerName: shopConversations.customerName,
            customerPhone: shopConversations.customerPhone,
            customerRegion: shopConversations.customerRegion,
            totalGhs: shopConversations.totalGhs,
            createdAt: shopConversations.createdAt,
            orderStatus: customerOrders.status,
            amountPaidGhs: customerOrders.amountPaidGhs,
            balanceDueGhs: customerOrders.balanceDueGhs,
        })
        .from(shopConversations)
        .leftJoin(customerOrders, eq(customerOrders.id, shopConversations.customerOrderId))
        .where(eq(shopConversations.id, conversationId))
        .limit(1);
    if (!row) return null;

    const messages = await db
        .select({
            id: shopMessages.id,
            sender: shopMessages.sender,
            senderName: shopMessages.senderName,
            body: shopMessages.body,
            createdAt: shopMessages.createdAt,
        })
        .from(shopMessages)
        .where(eq(shopMessages.conversationId, conversationId))
        .orderBy(asc(shopMessages.createdAt), asc(shopMessages.id));

    return {
        conversation: { ...row, createdAt: iso(row.createdAt)! },
        messages: messages.map<AdminChatMessage>((m) => ({ ...m, createdAt: iso(m.createdAt)! })),
    };
}
