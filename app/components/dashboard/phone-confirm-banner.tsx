"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Loader2, Smartphone, X } from "lucide-react";
import { toast } from "sonner";

type Status = { phone: string | null; confirmed: boolean; canConfirm: boolean; isOwner?: boolean };

const HIDE_KEY = "ventra_phone_confirm_hidden_on";
const today = () => new Date().toISOString().slice(0, 10);

const fetcher = async (url: string): Promise<Status | null> => {
    const res = await fetch(url);
    return res.ok ? res.json() : null;
};

/**
 * Asks the shop owner to confirm their phone number with an SMS code.
 * Can be hidden for the rest of the day; it comes back until the phone is confirmed.
 */
export function PhoneConfirmBanner() {
    const { data, mutate } = useSWR("/api/auth/phone-confirm", fetcher, { revalidateOnFocus: false });
    const [hidden, setHidden] = useState(
        () => typeof window !== "undefined" && window.localStorage.getItem(HIDE_KEY) === today(),
    );
    const [step, setStep] = useState<"idle" | "sending" | "code" | "checking">("idle");
    const [code, setCode] = useState("");

    if (!data || !data.isOwner || data.confirmed || hidden) return null;
    const hide = () => {
        window.localStorage.setItem(HIDE_KEY, today());
        setHidden(true);
    };

    const send = async () => {
        setStep("sending");
        const res = await fetch("/api/auth/phone-confirm", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action: "send" }),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) {
            toast.error(out.error ?? "Could not send the code.");
            setStep("idle");
            return;
        }
        if (out.devCode) toast.message(`Development code: ${out.devCode}`);
        toast.success("Code sent by text message.");
        setStep("code");
    };

    const verify = async () => {
        setStep("checking");
        const res = await fetch("/api/auth/phone-confirm", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action: "verify", code }),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) {
            toast.error(out.error ?? "That code didn't work.");
            setStep("code");
            return;
        }
        toast.success("Phone number confirmed.");
        await mutate({ ...data, confirmed: true }, { revalidate: false });
    };

    return (
        <div
            role="region"
            aria-label="Confirm your phone number"
            className="flex flex-col gap-2 border-b border-[#006c49]/15 bg-[#e8f5ef] px-4 py-2.5 text-[13px] text-[#003527] sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08] dark:bg-[#0f2a20] dark:text-[#d5f5e6]"
        >
            <p className="flex items-center gap-2">
                <Smartphone className="size-4 shrink-0" aria-hidden />
                {data.canConfirm ? (
                    step === "code" || step === "checking" ? (
                        <span>Type the 6-digit code we texted to {data.phone}.</span>
                    ) : (
                        <span>
                            <strong className="font-semibold">Confirm your phone number</strong> ({data.phone}) so we can
                            reach you about your account.
                        </span>
                    )
                ) : (
                    <span>
                        {data.phone ? (
                            <>
                                <strong className="font-semibold">Check your phone number</strong>: we can only text Ghana
                                numbers. Update it to confirm it.
                            </>
                        ) : (
                            <>
                                <strong className="font-semibold">Add your phone number</strong> so you can confirm it and
                                get account messages by text.
                            </>
                        )}
                    </span>
                )}
            </p>
            <div className="flex items-center gap-2">
                {!data.canConfirm ? (
                    <Link
                        href="/dashboard/settings/profile"
                        className="rounded-full bg-[#006c49] px-3 py-1 font-semibold text-white hover:bg-[#005a3c]"
                    >
                        {data.phone ? "Update phone number" : "Add phone number"}
                    </Link>
                ) : step === "code" || step === "checking" ? (
                    <form
                        className="flex items-center gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void verify();
                        }}
                    >
                        <input
                            value={code}
                            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            aria-label="6-digit code"
                            placeholder="123456"
                            className="w-24 rounded-lg border border-[#006c49]/30 bg-white px-2 py-1 text-center font-mono tracking-widest text-foreground outline-none focus:ring-2 focus:ring-[#006c49]/30 dark:bg-[#111]"
                        />
                        <button
                            type="submit"
                            disabled={code.length !== 6 || step === "checking"}
                            className="inline-flex items-center gap-1 rounded-full bg-[#006c49] px-3 py-1 font-semibold text-white hover:bg-[#005a3c] disabled:opacity-50"
                        >
                            {step === "checking" ? <Loader2 className="size-3.5 animate-spin" /> : null}
                            Confirm
                        </button>
                        <button type="button" onClick={() => void send()} className="font-medium underline underline-offset-2">
                            Send again
                        </button>
                    </form>
                ) : (
                    <button
                        type="button"
                        onClick={() => void send()}
                        disabled={step === "sending"}
                        className="inline-flex items-center gap-1 rounded-full bg-[#006c49] px-3 py-1 font-semibold text-white hover:bg-[#005a3c] disabled:opacity-60"
                    >
                        {step === "sending" ? <Loader2 className="size-3.5 animate-spin" /> : null}
                        Text me a code
                    </button>
                )}
                <button type="button" onClick={hide} aria-label="Hide for today" title="Hide for today" className="rounded-full p-1 hover:bg-black/5 dark:hover:bg-white/10">
                    <X className="size-4" />
                </button>
            </div>
        </div>
    );
}
