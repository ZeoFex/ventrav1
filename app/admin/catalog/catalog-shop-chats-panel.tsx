"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    Copy,
    Download,
    Loader2,
    Lock,
    MessagesSquare,
    Phone,
    Printer,
    Search,
    Store,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { authHeaders } from "./catalog-admin-utils";
import { CatalogPagination } from "./catalog-pagination";

const PAGE_SIZE = 25;

type ChatShop = {
    businessId: string;
    shopName: string;
    conversationCount: number;
    messageCount: number;
    lastMessageAt: string | null;
};

type ChatSummary = {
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

type ChatMessage = {
    id: string;
    sender: string;
    senderName: string;
    body: string;
    createdAt: string;
};

type Transcript = {
    conversation: {
        id: string;
        shopName: string;
        invoiceId: string;
        customerName: string;
        customerPhone: string;
        customerRegion: string;
        totalGhs: string;
        createdAt: string;
        orderStatus: string | null;
        amountPaidGhs: string | null;
        balanceDueGhs: string | null;
    };
    messages: ChatMessage[];
};

const STATUS_TONE: Record<string, string> = {
    open: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
    ready_for_pickup: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    cancelled: "bg-red-500/10 text-red-700 dark:text-red-300",
};

function OrderStatus({ status }: { status: string | null }) {
    if (!status) return null;
    return (
        <span
            className={cn(
                "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize",
                STATUS_TONE[status] ?? "bg-muted text-muted-foreground"
            )}
        >
            {status.replace(/_/g, " ")}
        </span>
    );
}

const dateTime = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

const timeOnly = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

function relative(iso: string | null) {
    if (!iso) return "No messages";
    const diff = Date.now() - new Date(iso).getTime();
    const min = Math.round(diff / 60000);
    if (min < 1) return "Just now";
    if (min < 60) return `${min}m ago`;
    const h = Math.round(min / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.round(h / 24);
    if (d < 7) return `${d}d ago`;
    return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function dayLabel(iso: string) {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    return d.toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

function initials(name: string) {
    return (
        name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0]?.toUpperCase())
            .join("") || "?"
    );
}

/** Name to show for a message: customer messages always carry the order's customer name. */
function displayName(m: ChatMessage, customerName: string) {
    if (m.sender === "shop") return m.senderName;
    const stored = m.senderName.trim();
    return stored && stored.toLowerCase() !== customerName.trim().toLowerCase() && stored.toLowerCase() !== "customer"
        ? `${customerName} (${stored})`
        : customerName;
}

/** Plain-text record of a chat, suitable for attaching to a dispute. */
function transcriptText(t: Transcript) {
    const c = t.conversation;
    const lines = [
        "VentraPOS order chat record",
        `Exported: ${new Date().toLocaleString()}`,
        "",
        `Shop:      ${c.shopName}`,
        `Invoice:   ${c.invoiceId}`,
        `Customer:  ${c.customerName} · ${c.customerPhone} · ${c.customerRegion}`,
        `Order:     GHS ${c.totalGhs}${c.orderStatus ? ` · ${c.orderStatus.replace(/_/g, " ")}` : ""}`,
        `Chat ID:   ${c.id}`,
        `Started:   ${dateTime(c.createdAt)}`,
        `Messages:  ${t.messages.length}`,
        "",
        "=".repeat(48),
        "",
    ];
    for (const m of t.messages) {
        const who =
            m.sender === "shop"
                ? `${m.senderName} (shop)`
                : `${displayName(m, c.customerName)} (customer)`;
        lines.push(`[${dateTime(m.createdAt)}] ${who}`);
        lines.push(m.body);
        lines.push("");
    }
    return lines.join("\n");
}

export function CatalogShopChatsPanel({ token, reloadKey = 0 }: { token: string; reloadKey?: number }) {
    const [shops, setShops] = useState<ChatShop[]>([]);
    const [chats, setChats] = useState<ChatSummary[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);
    const [shopId, setShopId] = useState<string | null>(null);
    const [draftQuery, setDraftQuery] = useState("");
    const [query, setQuery] = useState("");
    const [listLoading, setListLoading] = useState(true);
    const [listError, setListError] = useState<string | null>(null);

    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [transcript, setTranscript] = useState<Transcript | null>(null);
    const [transcriptLoading, setTranscriptLoading] = useState(false);
    const [transcriptError, setTranscriptError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const loadList = useCallback(async () => {
        setListLoading(true);
        setListError(null);
        try {
            const params = new URLSearchParams({
                limit: String(PAGE_SIZE),
                offset: String(page * PAGE_SIZE),
            });
            if (shopId) params.set("businessId", shopId);
            if (query) params.set("q", query);
            const res = await fetch(`/api/platform/shop-chats?${params}`, {
                headers: authHeaders(token),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
            setShops(json.shops);
            setChats(json.items);
            setTotal(json.total);
        } catch (err) {
            setListError(err instanceof Error ? err.message : "Could not load chats");
        } finally {
            setListLoading(false);
        }
    }, [token, page, shopId, query]);

    useEffect(() => {
        void loadList();
    }, [loadList, reloadKey]);

    useEffect(() => {
        if (!selectedId) {
            setTranscript(null);
            return;
        }
        let cancelled = false;
        setTranscriptLoading(true);
        setTranscriptError(null);
        fetch(`/api/platform/shop-chats/${selectedId}`, { headers: authHeaders(token) })
            .then(async (res) => {
                const json = await res.json();
                if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
                if (!cancelled) setTranscript(json as Transcript);
            })
            .catch((err) => {
                if (!cancelled)
                    setTranscriptError(err instanceof Error ? err.message : "Could not load chat");
            })
            .finally(() => {
                if (!cancelled) setTranscriptLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [selectedId, token, reloadKey]);

    const totalChats = useMemo(
        () => shops.reduce((n, s) => n + s.conversationCount, 0),
        [shops]
    );

    const grouped = useMemo(() => {
        const out: { day: string; items: ChatMessage[] }[] = [];
        for (const m of transcript?.messages ?? []) {
            const day = dayLabel(m.createdAt);
            const last = out[out.length - 1];
            if (last && last.day === day) last.items.push(m);
            else out.push({ day, items: [m] });
        }
        return out;
    }, [transcript]);

    const pickShop = (id: string | null) => {
        setShopId(id);
        setPage(0);
        setSelectedId(null);
    };

    const download = () => {
        if (!transcript) return;
        const blob = new Blob([transcriptText(transcript)], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const safeShop = transcript.conversation.shopName.replace(/[^\w-]+/g, "-").slice(0, 40);
        a.href = url;
        a.download = `chat-${safeShop}-${transcript.conversation.invoiceId}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const copy = async () => {
        if (!transcript) return;
        try {
            await navigator.clipboard.writeText(transcriptText(transcript));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            /* clipboard blocked — download still works */
        }
    };

    // Which column shows on small screens: shops → chats → transcript.
    const mobileStep = selectedId ? "transcript" : "list";

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-[13px] text-muted-foreground">
                <Lock className="size-4 shrink-0 text-[#006c49] dark:text-[#6ffbbe]" aria-hidden />
                <span>
                    Read-only record of messages between shops and their online customers. Admins
                    can view and export chats but never send or edit them.
                </span>
                <span className="ml-auto flex items-center gap-4 text-xs">
                    <span>
                        <b className="font-semibold tabular-nums text-foreground">{shops.length}</b> shops
                    </span>
                    <span>
                        <b className="font-semibold tabular-nums text-foreground">{totalChats}</b> chats
                    </span>
                </span>
            </div>

            <div className="grid min-h-[34rem] overflow-hidden rounded-2xl border bg-card lg:h-[calc(100dvh-15rem)] lg:grid-cols-[15rem_21rem_minmax(0,1fr)]">
                {/* Shops */}
                <section
                    className={cn(
                        "flex min-h-0 flex-col border-b border-[var(--admin-line)] lg:border-b-0 lg:border-r",
                        mobileStep === "transcript" && "hidden lg:flex"
                    )}
                    aria-label="Shops"
                >
                    <header className="px-4 pb-2 pt-4 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Shops
                    </header>
                    <ul className="flex gap-1.5 overflow-x-auto px-3 pb-3 lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-0.5 lg:overflow-y-auto">
                        <li className="shrink-0">
                            <ShopButton
                                active={shopId === null}
                                onClick={() => pickShop(null)}
                                name="All shops"
                                meta={`${totalChats} chats`}
                            />
                        </li>
                        {shops.map((s) => (
                            <li key={s.businessId} className="shrink-0">
                                <ShopButton
                                    active={shopId === s.businessId}
                                    onClick={() => pickShop(s.businessId)}
                                    name={s.shopName}
                                    meta={`${s.conversationCount} chats · ${relative(s.lastMessageAt)}`}
                                />
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Chats for the selected shop */}
                <section
                    className={cn(
                        "flex min-h-0 flex-col border-b border-[var(--admin-line)] lg:border-b-0 lg:border-r",
                        mobileStep === "transcript" && "hidden lg:flex"
                    )}
                    aria-label="Order chats"
                >
                    <form
                        className="border-b border-[var(--admin-line)] p-3"
                        onSubmit={(e) => {
                            e.preventDefault();
                            setPage(0);
                            setSelectedId(null);
                            setQuery(draftQuery.trim());
                        }}
                    >
                        <label className="relative block">
                            <span className="sr-only">Search chats</span>
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                value={draftQuery}
                                onChange={(e) => {
                                    setDraftQuery(e.target.value);
                                    if (e.target.value === "" && query) {
                                        setPage(0);
                                        setQuery("");
                                    }
                                }}
                                placeholder="Invoice, customer or phone…"
                                className="h-10 w-full rounded-lg border bg-background pl-9 pr-3 text-sm text-foreground"
                            />
                        </label>
                    </form>

                    <div className="min-h-0 flex-1 overflow-y-auto">
                        {listLoading ? (
                            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                                <Loader2 className="size-4 animate-spin" /> Loading chats…
                            </div>
                        ) : listError ? (
                            <p className="m-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                                {listError}
                            </p>
                        ) : chats.length === 0 ? (
                            <div className="px-6 py-16 text-center">
                                <MessagesSquare className="mx-auto size-8 text-muted-foreground/50" />
                                <p className="mt-3 text-sm font-medium text-foreground">No chats found</p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {query ? "Try a different search." : "Chats appear when customers order online."}
                                </p>
                            </div>
                        ) : (
                            <ul className="divide-y divide-[var(--admin-line)]">
                                {chats.map((c) => {
                                    const active = c.id === selectedId;
                                    return (
                                        <li key={c.id}>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedId(c.id)}
                                                className={cn(
                                                    "relative block w-full px-4 py-3 text-left transition-colors",
                                                    active
                                                        ? "bg-[#e6f4ee] dark:bg-[#6ffbbe]/[0.08]"
                                                        : "hover:bg-[var(--admin-canvas)]"
                                                )}
                                                aria-current={active ? "true" : undefined}
                                            >
                                                {active ? (
                                                    <span className="absolute inset-y-0 left-0 w-[3px] bg-[#006c49] dark:bg-[#6ffbbe]" aria-hidden />
                                                ) : null}
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="truncate text-sm font-semibold text-foreground">
                                                        {c.customerName}
                                                    </p>
                                                    <span className="shrink-0 text-[11px] text-muted-foreground">
                                                        {relative(c.lastMessageAt ?? c.createdAt)}
                                                    </span>
                                                </div>
                                                <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-muted-foreground">
                                                    <span className="font-mono">{c.invoiceId}</span>
                                                    {shopId === null ? (
                                                        <span className="truncate">· {c.shopName}</span>
                                                    ) : null}
                                                </div>
                                                <p className="mt-1.5 line-clamp-1 text-[12.5px] text-muted-foreground">
                                                    {c.lastMessage ? (
                                                        <>
                                                            <span className="font-medium text-foreground/80">
                                                                {c.lastSender === "shop" ? "Shop: " : `${c.customerName.split(/\s+/)[0]}: `}
                                                            </span>
                                                            {c.lastMessage}
                                                        </>
                                                    ) : (
                                                        <i>No messages yet</i>
                                                    )}
                                                </p>
                                                <div className="mt-2 flex items-center gap-2">
                                                    <OrderStatus status={c.orderStatus} />
                                                    <span className="text-[11px] tabular-nums text-muted-foreground">
                                                        {c.messageCount} msg · GHS {c.totalGhs}
                                                    </span>
                                                </div>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                    {total > PAGE_SIZE ? (
                        <div className="border-t border-[var(--admin-line)] px-3 py-2">
                            <CatalogPagination
                                total={total}
                                page={page}
                                pageSize={PAGE_SIZE}
                                onPageChange={(p) => {
                                    setPage(p);
                                    setSelectedId(null);
                                }}
                                disabled={listLoading}
                            />
                        </div>
                    ) : null}
                </section>

                {/* Transcript */}
                <section
                    className={cn(
                        "flex min-h-[30rem] flex-col lg:min-h-0",
                        mobileStep === "list" && "hidden lg:flex"
                    )}
                    aria-label="Chat transcript"
                >
                    {!selectedId ? (
                        <div className="m-auto max-w-xs px-6 py-16 text-center">
                            <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-[#e6f4ee] text-[#006c49] dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]">
                                <MessagesSquare className="size-6" />
                            </span>
                            <p className="mt-4 text-sm font-semibold text-foreground">Select a chat</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Pick a shop, then an order to read the full conversation.
                            </p>
                        </div>
                    ) : transcriptLoading && !transcript ? (
                        <div className="m-auto flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="size-4 animate-spin" /> Loading conversation…
                        </div>
                    ) : transcriptError ? (
                        <p className="m-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                            {transcriptError}
                        </p>
                    ) : transcript ? (
                        <>
                            <header className="border-b border-[var(--admin-line)] px-4 py-3 sm:px-5">
                                <div className="flex items-start gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedId(null)}
                                        className="-ml-1 flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-[var(--admin-canvas)] lg:hidden"
                                        aria-label="Back to chats"
                                    >
                                        <ArrowLeft className="size-4" />
                                    </button>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="truncate font-semibold text-foreground">
                                                {transcript.conversation.customerName}
                                            </h3>
                                            <OrderStatus status={transcript.conversation.orderStatus} />
                                        </div>
                                        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1">
                                                <Store className="size-3.5" /> {transcript.conversation.shopName}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Phone className="size-3.5" /> {transcript.conversation.customerPhone}
                                            </span>
                                            <span>{transcript.conversation.customerRegion}</span>
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                        <IconAction label={copied ? "Copied" : "Copy transcript"} onClick={() => void copy()}>
                                            <Copy className="size-4" />
                                        </IconAction>
                                        <IconAction label="Download transcript" onClick={download}>
                                            <Download className="size-4" />
                                        </IconAction>
                                        <IconAction label="Print" onClick={() => window.print()}>
                                            <Printer className="size-4" />
                                        </IconAction>
                                    </div>
                                </div>
                                <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    <Fact label="Invoice" value={transcript.conversation.invoiceId} mono />
                                    <Fact label="Order total" value={`GHS ${transcript.conversation.totalGhs}`} />
                                    <Fact
                                        label="Balance due"
                                        value={
                                            transcript.conversation.balanceDueGhs != null
                                                ? `GHS ${transcript.conversation.balanceDueGhs}`
                                                : "None"
                                        }
                                    />
                                    <Fact label="Chat started" value={dateTime(transcript.conversation.createdAt)} />
                                </dl>
                            </header>

                            <div className="admin-chat-scroll min-h-0 flex-1 overflow-y-auto bg-[var(--admin-canvas)] px-4 py-5 sm:px-6">
                                {transcript.messages.length === 0 ? (
                                    <p className="py-12 text-center text-sm text-muted-foreground">
                                        No messages in this chat yet.
                                    </p>
                                ) : (
                                    grouped.map((g) => (
                                        <div key={g.day} className="mb-4">
                                            <div className="sticky top-0 z-10 mb-3 flex justify-center">
                                                <span className="rounded-full border border-[var(--admin-line)] bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm">
                                                    {g.day}
                                                </span>
                                            </div>
                                            <ol className="space-y-2.5">
                                                {g.items.map((m) => {
                                                    const fromShop = m.sender === "shop";
                                                    const name = displayName(m, transcript.conversation.customerName);
                                                    return (
                                                        <li
                                                            key={m.id}
                                                            className={cn("flex items-end gap-2", fromShop && "flex-row-reverse")}
                                                        >
                                                            <span
                                                                className={cn(
                                                                    "flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                                                                    fromShop
                                                                        ? "bg-[#006c49] text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
                                                                        : "bg-white text-foreground ring-1 ring-[var(--admin-line)] dark:bg-white/10"
                                                                )}
                                                                aria-hidden
                                                            >
                                                                {initials(name)}
                                                            </span>
                                                            <div className={cn("max-w-[78%]", fromShop && "text-right")}>
                                                                <p className="mb-1 px-1 text-[11px] text-muted-foreground">
                                                                    <span className="font-medium text-foreground/80">{name}</span>
                                                                    {" · "}
                                                                    {fromShop ? "Shop" : "Customer"}
                                                                    {" · "}
                                                                    <time dateTime={m.createdAt} title={dateTime(m.createdAt)}>
                                                                        {timeOnly(m.createdAt)}
                                                                    </time>
                                                                </p>
                                                                <div
                                                                    className={cn(
                                                                        "inline-block whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-left text-sm leading-relaxed shadow-sm",
                                                                        fromShop
                                                                            ? "rounded-br-md bg-[#006c49] text-white dark:bg-[#0f5a40]"
                                                                            : "rounded-bl-md bg-white text-foreground ring-1 ring-[var(--admin-line)] dark:bg-[#1a1d1c]"
                                                                    )}
                                                                >
                                                                    {m.body}
                                                                </div>
                                                            </div>
                                                        </li>
                                                    );
                                                })}
                                            </ol>
                                        </div>
                                    ))
                                )}
                            </div>
                            <footer className="flex items-center gap-2 border-t border-[var(--admin-line)] px-4 py-2.5 text-[11.5px] text-muted-foreground sm:px-5">
                                <Lock className="size-3.5" aria-hidden />
                                {transcript.messages.length} messages · read-only record · chat ID{" "}
                                <span className="truncate font-mono">{transcript.conversation.id}</span>
                            </footer>
                        </>
                    ) : null}
                </section>
            </div>
        </div>
    );
}

function ShopButton({
    active,
    onClick,
    name,
    meta,
}: {
    active: boolean;
    onClick: () => void;
    name: string;
    meta: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                "flex w-full min-w-[10rem] items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors lg:min-w-0",
                active
                    ? "bg-[#e6f4ee] text-[#003527] dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]"
                    : "text-foreground hover:bg-[var(--admin-canvas)]"
            )}
        >
            <span
                className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-md text-[11px] font-bold",
                    active
                        ? "bg-[#006c49] text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
                        : "bg-[var(--admin-canvas)] text-muted-foreground ring-1 ring-inset ring-[var(--admin-line)]"
                )}
            >
                {initials(name)}
            </span>
            <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium">{name}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{meta}</span>
            </span>
        </button>
    );
}

function IconAction({
    label,
    onClick,
    children,
}: {
    label: string;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={label}
            aria-label={label}
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-[var(--admin-canvas)] hover:text-foreground"
        >
            {children}
        </button>
    );
}

function Fact({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
    return (
        <div className="rounded-lg bg-[var(--admin-canvas)] px-3 py-2">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</dt>
            <dd className={cn("mt-0.5 truncate text-[13px] font-medium text-foreground", mono && "font-mono")}>
                {value}
            </dd>
        </div>
    );
}
