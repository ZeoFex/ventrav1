"use client";

import { useState } from "react";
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
import { AmountInput } from "@/app/components/dashboard/ui/amount-input";
import { parseAmountInput } from "@/app/lib/parse-amount";

export type PayTarget = {
    /** One delivery, or null for "the whole balance, oldest delivery first". */
    orderId: string | null;
    reference?: string;
    owedGhs: number;
};

/** Record money paid to a supplier after the delivery was saved. */
export function SupplierPayDialog({
    supplierId,
    supplierName,
    target,
    methods,
    onClose,
    onPaid,
}: {
    supplierId: string;
    supplierName: string;
    target: PayTarget | null;
    methods: readonly { value: string; label: string }[];
    onClose: () => void;
    onPaid: () => void | Promise<void>;
}) {
    const [amount, setAmount] = useState("");
    const [method, setMethod] = useState("cash");
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);

    const owed = target?.owedGhs ?? 0;

    async function submit() {
        if (!target) return;
        const value = Math.round((parseAmountInput(amount) || 0) * 100) / 100;
        if (value <= 0) return toast.error("Enter how much you paid.");
        if (value > owed + 0.005) return toast.error(`That is more than you owe (₵${owed.toFixed(2)}).`);
        setBusy(true);
        try {
            const res = await fetch(`/api/suppliers/${supplierId}/payments`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ amountGhs: value, paymentMethod: method, orderId: target.orderId, note: note.trim() || null }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Could not save the payment.");
            toast.success(
                Number(data.outstandingGhs) > 0
                    ? `Payment saved. You now owe ₵${Number(data.outstandingGhs).toFixed(2)}.`
                    : `Payment saved. You owe ${supplierName} nothing now.`,
            );
            setAmount("");
            setNote("");
            await onPaid();
            onClose();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not save the payment.");
        } finally {
            setBusy(false);
        }
    }

    const field =
        "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#006c49] focus:ring-2 focus:ring-[#006c49]/20";

    return (
        <Dialog open={!!target} onOpenChange={(o) => (!o ? onClose() : undefined)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Pay {supplierName}</DialogTitle>
                    <DialogDescription>
                        {target?.orderId
                            ? `For delivery ${target.reference ?? ""}. You owe ₵${owed.toFixed(2)} on it.`
                            : `You owe ₵${owed.toFixed(2)} in total. The payment clears the oldest deliveries first.`}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                    <label className="block text-sm font-medium">
                        Amount paid (₵)
                        <div className="mt-1 flex gap-2">
                            <AmountInput value={amount} onChange={setAmount} placeholder="0.00" className={`${field} mt-0`} autoFocus />
                            <button
                                type="button"
                                onClick={() => setAmount(owed.toFixed(2))}
                                className="shrink-0 rounded-lg border border-border px-3 text-[13px] font-medium hover:bg-muted/50"
                            >
                                All ₵{owed.toFixed(2)}
                            </button>
                        </div>
                    </label>
                    <label className="block text-sm font-medium">
                        How you paid
                        <select value={method} onChange={(e) => setMethod(e.target.value)} className={field}>
                            {methods.map((m) => (
                                <option key={m.value} value={m.value}>
                                    {m.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="block text-sm font-medium">
                        Note (optional)
                        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="For example: MoMo ref 12345" className={field} />
                    </label>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={submit} disabled={busy}>
                        {busy ? "Saving…" : "Save payment"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
