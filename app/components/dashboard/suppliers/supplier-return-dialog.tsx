"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

export type ReturnTarget = { orderId: string; reference: string };

type Line = {
    id: string;
    productName: string;
    quantityTotal: number;
    unitCostGhs: string;
};

/** Pick items from a recorded delivery to send back to the supplier. */
export function SupplierReturnDialog({
    target,
    supplierName,
    onClose,
    onReturned,
}: {
    target: ReturnTarget | null;
    supplierName: string;
    onClose: () => void;
    onReturned: () => void | Promise<void>;
}) {
    const [lines, setLines] = useState<Line[] | null>(null);
    const [qty, setQty] = useState<Record<string, string>>({});
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!target) return;
        let gone = false;
        fetch(`/api/supply-orders/${target.orderId}`)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load"))))
            .then((d: { lines: Line[] }) => {
                if (!gone) setLines(d.lines.filter((l) => l.quantityTotal > 0));
            })
            .catch(() => {
                if (!gone) toast.error("Could not load this delivery.");
            });
        return () => {
            gone = true;
            setLines(null);
            setQty({});
            setReason("");
        };
    }, [target]);

    const chosen = (lines ?? [])
        .map((l) => ({ line: l, n: Math.floor(Number(qty[l.id] || 0)) }))
        .filter((c) => c.n > 0);
    const value = chosen.reduce((s, c) => s + c.n * Number(c.line.unitCostGhs), 0);

    async function submit() {
        if (!target) return;
        if (!chosen.length) return toast.error("Type how many of each item you are sending back.");
        const over = chosen.find((c) => c.n > c.line.quantityTotal);
        if (over) return toast.error(`Only ${over.line.quantityTotal} of ${over.line.productName} are on this delivery.`);
        if (reason.trim().length < 3) return toast.error("Say why, for example: 2 phones have faulty screens.");
        setBusy(true);
        try {
            const res = await fetch(`/api/supply-orders/${target.orderId}/returns`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    items: chosen.map((c) => ({ lineId: c.line.id, quantity: c.n })),
                    reason: reason.trim(),
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Could not save the return.");
            const bal = Number(data.balanceGhs);
            toast.success(
                bal < 0
                    ? `Return saved and taken out of stock. ${supplierName} now owes you ₵${Math.abs(bal).toFixed(2)} for this delivery.`
                    : `Return saved and taken out of stock. You owe ₵${bal.toFixed(2)} on this delivery.`,
            );
            await onReturned();
            onClose();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not save the return.");
        } finally {
            setBusy(false);
        }
    }

    const field =
        "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#006c49] focus:ring-2 focus:ring-[#006c49]/20";

    return (
        <Dialog open={!!target} onOpenChange={(o) => (!o ? onClose() : undefined)}>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Return items to {supplierName}</DialogTitle>
                    <DialogDescription>
                        From delivery {target?.reference}. Type how many of each item go back. They come out of your
                        stock, and what you owe for this delivery goes down by their cost.
                    </DialogDescription>
                </DialogHeader>
                {lines === null ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">Loading the delivery…</p>
                ) : lines.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">Nothing is left on this delivery to return.</p>
                ) : (
                    <div className="space-y-2">
                        {lines.map((l) => (
                            <div key={l.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">{l.productName}</p>
                                    <p className="text-[12px] text-muted-foreground">
                                        {l.quantityTotal} delivered · ₵{Number(l.unitCostGhs).toFixed(2)} each
                                    </p>
                                </div>
                                <input
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    max={l.quantityTotal}
                                    step={1}
                                    value={qty[l.id] ?? ""}
                                    onChange={(e) => setQty((p) => ({ ...p, [l.id]: e.target.value }))}
                                    placeholder="0"
                                    aria-label={`How many ${l.productName} to return`}
                                    className={`${field} w-20 shrink-0 text-right`}
                                />
                            </div>
                        ))}
                        <label className="block pt-1 text-sm font-medium">
                            Why are they going back?
                            <input
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                maxLength={200}
                                placeholder="For example: 2 phones have faulty screens"
                                className={`${field} mt-1 w-full`}
                            />
                        </label>
                        {chosen.length ? (
                            <p className="text-sm text-muted-foreground">
                                Sending back {chosen.reduce((s, c) => s + c.n, 0)} items worth{" "}
                                <span className="font-semibold text-foreground">₵{value.toFixed(2)}</span>.
                            </p>
                        ) : null}
                    </div>
                )}
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={submit} disabled={busy || !lines?.length}>
                        {busy ? "Saving…" : "Save return"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
