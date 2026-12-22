"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type TextUIPart, type UIMessage } from "ai";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, RotateCcw, Square, X } from "lucide-react";
import { HelpMarkdown } from "@/app/help/help-markdown";
import { cn } from "@/lib/utils";

/** Same mascot artwork as the shop dashboard's Zuri. */
export const ZURI_MASCOT_SRC = "/3d%20fab.png";

const SUGGESTIONS = [
    "How far are we? Give me a progress summary.",
    "Which shops are past due or expiring soon?",
    "Which shops haven't finished onboarding?",
    "What happened on the platform today?",
];

function textOf(message: UIMessage) {
    return message.parts
        .filter((p): p is TextUIPart => p.type === "text")
        .map((p) => p.text)
        .join("");
}

export function ZuriAvatar({ size = 28, className }: { size?: number; className?: string }) {
    return (
        <span
            className={cn("relative inline-flex shrink-0 overflow-hidden rounded-full", className)}
            style={{ width: size, height: size }}
        >
            <Image src={ZURI_MASCOT_SRC} alt="" width={size} height={size} className="object-cover" />
        </span>
    );
}

/** Slide-over chat where platform admins talk to Zuri about the whole platform. */
export function CatalogAdminZuri({
    token,
    open,
    onClose,
}: {
    token: string;
    open: boolean;
    onClose: () => void;
}) {
    const transport = useMemo(
        () =>
            new DefaultChatTransport({
                api: "/api/platform/zuri/chat",
                headers: { Authorization: `Bearer ${token}` },
            }),
        [token],
    );
    const { messages, sendMessage, status, error, stop, clearError, setMessages } = useChat({
        transport,
    });
    const [input, setInput] = useState("");
    const listRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const busy = status === "submitted" || status === "streaming";

    useEffect(() => {
        if (open) window.setTimeout(() => inputRef.current?.focus(), 120);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    useEffect(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }, [messages, status]);

    const ask = async (text: string) => {
        const q = text.trim();
        if (!q || busy) return;
        clearError();
        setInput("");
        await sendMessage({ text: q });
    };

    const lastIsUser = messages[messages.length - 1]?.role === "user";

    return (
        <>
            {open ? (
                <button
                    type="button"
                    aria-label="Close Zuri"
                    onClick={onClose}
                    className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px] lg:bg-transparent lg:backdrop-blur-0"
                />
            ) : null}
            <aside
                role="dialog"
                aria-label="Zuri admin assistant"
                aria-hidden={!open}
                className={cn(
                    "fixed inset-y-0 right-0 z-50 flex w-full max-w-[26rem] flex-col border-l border-[var(--admin-line)] bg-card shadow-[-12px_0_40px_-20px_rgba(0,0,0,0.35)] motion-safe:transition-transform motion-safe:duration-200",
                    open ? "translate-x-0" : "pointer-events-none translate-x-full",
                )}
            >
                <header className="flex items-center gap-3 border-b border-[var(--admin-line)] px-4 py-3">
                    <ZuriAvatar size={36} />
                    <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold text-foreground">Zuri</p>
                        <p className="truncate text-[11.5px] text-muted-foreground">
                            Platform assistant · reads live admin data
                        </p>
                    </div>
                    {messages.length > 0 ? (
                        <button
                            type="button"
                            onClick={() => {
                                stop();
                                setMessages([]);
                                clearError();
                            }}
                            title="New conversation"
                            aria-label="New conversation"
                            className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-[var(--admin-canvas)] hover:text-foreground"
                        >
                            <RotateCcw className="size-4" />
                        </button>
                    ) : null}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-[var(--admin-canvas)] hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </header>

                <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
                    {messages.length === 0 ? (
                        <div className="flex h-full flex-col">
                            <div className="mt-6 text-center">
                                <ZuriAvatar size={64} className="mx-auto" />
                                <p className="mt-4 text-[15px] font-semibold text-foreground">
                                    Let&apos;s look at the platform together
                                </p>
                                <p className="mx-auto mt-1 max-w-[18rem] text-[12.5px] text-muted-foreground">
                                    Ask about progress, shops, billing, the catalog or recent activity.
                                    I answer from live platform data.
                                </p>
                            </div>
                            <div className="mt-auto space-y-2 pt-6">
                                {SUGGESTIONS.map((s) => (
                                    <button
                                        key={s}
                                        type="button"
                                        onClick={() => void ask(s)}
                                        className="block w-full rounded-xl border border-[var(--admin-line)] px-3.5 py-2.5 text-left text-[13px] text-foreground transition-colors hover:border-[#1f6b52]/40 hover:bg-[#1f6b52]/[0.04] dark:hover:border-[#57c398]/40"
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <ol className="space-y-4">
                            {messages.map((m) =>
                                m.role === "user" ? (
                                    <li key={m.id} className="flex justify-end">
                                        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[#003527] px-3.5 py-2 text-[13.5px] text-white dark:bg-[#1f6b52]">
                                            {textOf(m)}
                                        </p>
                                    </li>
                                ) : (
                                    <li key={m.id} className="flex gap-2.5">
                                        <ZuriAvatar size={26} className="mt-0.5" />
                                        <div className="min-w-0 flex-1 text-[13.5px] [&_p]:my-1.5 [&_table]:text-[12.5px]">
                                            <HelpMarkdown content={textOf(m)} />
                                        </div>
                                    </li>
                                ),
                            )}
                            {busy && lastIsUser ? (
                                <li className="flex items-center gap-2.5">
                                    <ZuriAvatar size={26} />
                                    <span className="flex gap-1" aria-label="Zuri is thinking">
                                        {[0, 1, 2].map((i) => (
                                            <span
                                                key={i}
                                                className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60"
                                                style={{ animationDelay: `${i * 120}ms` }}
                                            />
                                        ))}
                                    </span>
                                </li>
                            ) : null}
                        </ol>
                    )}
                    {error ? (
                        <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive" role="alert">
                            {error.message || "Zuri couldn't answer. Try again."}
                        </p>
                    ) : null}
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        void ask(input);
                    }}
                    className="border-t border-[var(--admin-line)] p-3"
                >
                    <div className="flex items-end gap-2 rounded-2xl border border-[var(--admin-line-strong)] bg-background px-3 py-2 focus-within:border-[#1f6b52] focus-within:ring-2 focus-within:ring-[#95d3ba]/30">
                        <textarea
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    void ask(input);
                                }
                            }}
                            rows={1}
                            placeholder="Ask Zuri about the platform…"
                            className="max-h-32 min-h-[1.5rem] flex-1 resize-none border-0 bg-transparent py-1 text-[13.5px] text-foreground outline-none !shadow-none placeholder:text-muted-foreground"
                        />
                        {busy ? (
                            <button
                                type="button"
                                onClick={() => stop()}
                                aria-label="Stop"
                                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
                            >
                                <Square className="size-3.5" />
                            </button>
                        ) : (
                            <button
                                type="submit"
                                disabled={!input.trim()}
                                aria-label="Send"
                                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#003527] text-white transition-opacity disabled:opacity-30 dark:bg-[#6ffbbe] dark:text-[#003527]"
                            >
                                <ArrowUp className="size-4" />
                            </button>
                        )}
                    </div>
                    <p className="mt-1.5 px-1 text-[10.5px] text-muted-foreground">
                        Zuri can read platform data but can&apos;t change anything.
                    </p>
                </form>
            </aside>
        </>
    );
}
