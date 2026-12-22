"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Loader2, Mail, MailWarning } from "lucide-react";
import { cn } from "@/lib/utils";
import { authHeaders } from "./catalog-admin-utils";

export type AdminEmailState = {
    email: string;
    emailVerified: boolean;
    emailNotifications: boolean;
};

/** Verify the admin's email with a code, and choose whether notifications are emailed. */
export function CatalogAdminEmailSection({
    token,
    state,
    onChanged,
}: {
    token: string;
    state: AdminEmailState;
    onChanged: () => void;
}) {
    const [step, setStep] = useState<"idle" | "code">("idle");
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState<"send" | "confirm" | "toggle" | null>(null);
    const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        if (cooldown <= 0) return;
        const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => window.clearTimeout(t);
    }, [cooldown]);

    const call = async (path: string, method: string, body?: unknown) => {
        const res = await fetch(path, {
            method,
            headers: { ...authHeaders(token), "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            if (typeof data.retryAfterSeconds === "number") setCooldown(data.retryAfterSeconds);
            throw new Error(data.error ?? `HTTP ${res.status}`);
        }
        return data;
    };

    const sendCode = async () => {
        setBusy("send");
        setMsg(null);
        try {
            await call("/api/superadmin/me/email-verification", "POST");
            setStep("code");
            setCode("");
            setCooldown(60);
            setMsg({ text: `We sent a 6-digit code to ${state.email}.`, bad: false });
        } catch (err) {
            setMsg({ text: err instanceof Error ? err.message : "Could not send the code.", bad: true });
        } finally {
            setBusy(null);
        }
    };

    const confirm = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy("confirm");
        setMsg(null);
        try {
            await call("/api/superadmin/me/email-verification/confirm", "POST", { code });
            setStep("idle");
            setMsg({ text: "Email verified. Notifications will now be emailed to you.", bad: false });
            onChanged();
        } catch (err) {
            setMsg({ text: err instanceof Error ? err.message : "Could not verify.", bad: true });
        } finally {
            setBusy(null);
        }
    };

    const toggle = async () => {
        setBusy("toggle");
        setMsg(null);
        try {
            await call("/api/superadmin/me/notifications", "PATCH", {
                emailNotifications: !state.emailNotifications,
            });
            onChanged();
        } catch (err) {
            setMsg({ text: err instanceof Error ? err.message : "Could not save.", bad: true });
        } finally {
            setBusy(null);
        }
    };

    return (
        <section className="rounded-xl border border-border p-4">
            <div className="flex items-start gap-3">
                <span
                    className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg",
                        state.emailVerified
                            ? "bg-[#e6f4ee] text-[#006c49] dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]"
                            : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    )}
                >
                    {state.emailVerified ? <BadgeCheck className="size-5" /> : <MailWarning className="size-5" />}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Email and notifications</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
                        <span className="truncate">{state.email}</span>
                        <span
                            className={cn(
                                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                state.emailVerified
                                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                    : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                            )}
                        >
                            {state.emailVerified ? "Verified" : "Not verified"}
                        </span>
                    </p>
                </div>
            </div>

            {!state.emailVerified ? (
                <div className="mt-3 space-y-3">
                    <p className="text-[13px] text-muted-foreground">
                        Verify this address to get platform notifications (new shops, past-due and
                        expiring subscriptions, bulk imports) by email.
                    </p>
                    {step === "code" ? (
                        <form onSubmit={confirm} className="flex gap-2">
                            <input
                                value={code}
                                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                placeholder="6-digit code"
                                aria-label="Verification code"
                                className="h-10 w-36 rounded-lg border border-input bg-background px-3 text-center font-mono text-base tracking-[0.3em] text-foreground"
                            />
                            <button
                                type="submit"
                                disabled={code.length < 6 || busy !== null}
                                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#003527] px-4 text-sm font-semibold text-white disabled:opacity-50 dark:bg-[#6ffbbe] dark:text-[#003527]"
                            >
                                {busy === "confirm" ? <Loader2 className="size-4 animate-spin" /> : null}
                                Verify
                            </button>
                            <button
                                type="button"
                                onClick={() => void sendCode()}
                                disabled={cooldown > 0 || busy !== null}
                                className="h-10 px-2 text-[13px] font-medium text-[#006c49] hover:underline disabled:text-muted-foreground disabled:no-underline dark:text-[#6ffbbe]"
                            >
                                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend"}
                            </button>
                        </form>
                    ) : (
                        <button
                            type="button"
                            onClick={() => void sendCode()}
                            disabled={busy !== null || cooldown > 0}
                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#003527] px-4 text-sm font-semibold text-white disabled:opacity-50 dark:bg-[#6ffbbe] dark:text-[#003527]"
                        >
                            {busy === "send" ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                            {cooldown > 0 ? `Send code (${cooldown}s)` : "Send verification code"}
                        </button>
                    )}
                </div>
            ) : (
                <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-[var(--admin-canvas,#f5f5f5)] px-3 py-2.5">
                    <span className="text-[13px] text-foreground">
                        Email me platform notifications
                        <span className="block text-[11.5px] text-muted-foreground">
                            New shops, setup finished, past due, expiring, bulk imports
                        </span>
                    </span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={state.emailNotifications}
                        onClick={() => void toggle()}
                        disabled={busy !== null}
                        className={cn(
                            "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60",
                            state.emailNotifications ? "bg-[#006c49] dark:bg-[#57c398]" : "bg-muted-foreground/30"
                        )}
                    >
                        <span
                            className={cn(
                                "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
                                state.emailNotifications ? "translate-x-[1.375rem]" : "translate-x-0.5"
                            )}
                        />
                    </button>
                </label>
            )}

            {msg ? (
                <p
                    className={cn(
                        "mt-3 rounded-lg px-3 py-2 text-[12.5px]",
                        msg.bad ? "bg-destructive/10 text-destructive" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    )}
                    role={msg.bad ? "alert" : "status"}
                >
                    {msg.text}
                </p>
            ) : null}
        </section>
    );
}
