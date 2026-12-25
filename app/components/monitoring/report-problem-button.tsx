"use client";
import { SUPPORT_EMAIL } from "@/app/lib/contact-emails";

import { LifeBuoy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const TOPICS = [
    { value: "broken", label: "Something isn't working" },
    { value: "payments", label: "Payments and billing" },
    { value: "printing", label: "Printing and receipts" },
    { value: "other", label: "Something else" },
];

const toBase64 = (f: File) =>
    new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
        r.onerror = () => reject(r.error);
        r.readAsDataURL(f);
    });

/** "Report a problem" (in the sidebar footer): the shop describes what went wrong (optionally with a screenshot) and the VentraPOS team is told at once. */
export function ReportProblemButton({ isCollapsed = false }: { isCollapsed?: boolean }) {
    const [open, setOpen] = useState(false);
    const [topic, setTopic] = useState("broken");
    const [note, setNote] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit() {
        if (note.trim().length < 10) return toast.error("Tell us what you were doing and what went wrong.");
        if (file && file.size > 1_000_000) return toast.error("The screenshot is too big. Please use one under 1 MB.");
        setBusy(true);
        try {
            const screenshot = file ? { mime: file.type, base64: await toBase64(file) } : undefined;
            const res = await fetch("/api/zf-report", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ kind: "REPORT", topic, note, url: location.pathname, screenshot }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Could not send");
            toast.success("Thank you. We got your report, and someone from our team will get back to you as soon as possible.");
            setOpen(false);
            setNote("");
            setFile(null);
        } catch (e) {
            toast.error(
                `${e instanceof Error ? e.message : "Could not send."} You can also email ${SUPPORT_EMAIL}.`,
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    aria-label="Report a problem"
                    title="Report a problem"
                    className={`tap-target flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-[#006c49] dark:hover:text-[#6ffbbe] ${isCollapsed ? "justify-center" : ""}`}
                >
                    <LifeBuoy className="size-5 shrink-0 text-[#006c49] dark:text-[#6ffbbe]" aria-hidden />
                    {!isCollapsed ? <span className="truncate">Report a problem</span> : null}
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Report a problem</DialogTitle>
                    <DialogDescription>Tell us what went wrong. The VentraPOS team gets it straight away.</DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                    <label className="block text-sm font-medium">
                        What is it about?
                        <select className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm" value={topic} onChange={(e) => setTopic(e.target.value)}>
                            {TOPICS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                    </label>
                    <label className="block text-sm font-medium">
                        What happened?
                        <textarea className="mt-1 min-h-28 w-full rounded-md border border-border bg-background px-3 py-2 text-sm" maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What were you doing, and what went wrong? For example: after every sale the printer prints an empty page." />
                    </label>
                    <label className="block text-sm font-medium">
                        Screenshot (optional)
                        <input type="file" accept="image/png,image/jpeg,image/webp" className="mt-1 block w-full text-sm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                    </label>
                    <p className="text-xs text-muted-foreground">
                        Please don&apos;t include passwords or card numbers. You can also email{" "}
                        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium underline">{SUPPORT_EMAIL}</a>.
                    </p>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button onClick={submit} disabled={busy}>{busy ? "Sending…" : "Send report"}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
