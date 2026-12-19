"use client";

import { Printer } from "lucide-react";

export function PrintReceiptButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-full bg-[#003527] px-4 py-2 text-sm font-semibold text-white print:hidden"
    >
      <Printer className="size-4" aria-hidden />
      Print or save as PDF
    </button>
  );
}
