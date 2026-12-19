"use client";

import Link from "next/link";
import { AlertTriangle, ChevronRight, MapPin, Package, Plus, Store } from "lucide-react";
import { useBranches } from "./branches/branches-data-hooks";
import { useBranchContext } from "./branch-context";
import { Skeleton } from "./ui/skeleton";

export type BranchListItem = {
  id: string;
  name: string;
  code?: string | null;
  region?: string | null;
  address?: string | null;
  isMain?: boolean | null;
  status?: string | null;
};

export type BranchStats = {
  todaySalesGhs?: number;
  todayTransactions?: number;
  productCount?: number;
  lowStockCount?: number;
};

function formatGhs(n: number): string {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

/**
 * Branch cards: tapping one switches the whole dashboard to that branch.
 * Used in place of blank "Select a branch" screens while viewing All Branches.
 */
export function BranchCardGrid({
  stats,
  actionLabel = "Open",
}: {
  stats?: Map<string, BranchStats>;
  actionLabel?: string;
}) {
  const { branches, isLoading } = useBranches();
  const { setBranchId } = useBranchContext();
  const list = (branches as BranchListItem[]).filter((b) => b.status !== "inactive");

  if (isLoading) {
    return (
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-[5.5rem] rounded-2xl" />
        <Skeleton className="h-[5.5rem] rounded-2xl" />
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <Link
        href="/dashboard/branches/new"
        className="flex items-center gap-3 rounded-2xl border border-dashed border-[#d7e0db] bg-white p-4 text-[13px] font-semibold text-[#006c49] dark:border-white/10 dark:bg-[#111] dark:text-[#6ffbbe]"
      >
        <Plus className="size-4" aria-hidden />
        Add your first branch
      </Link>
    );
  }

  return (
    <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((branch) => {
        const s = stats ? (stats.get(branch.id) ?? {}) : undefined;
        const place = [branch.region, branch.address].filter(Boolean).join(" · ");
        return (
          <li key={branch.id}>
            <button
              type="button"
              onClick={() => setBranchId(branch.id)}
              className="group flex w-full items-center gap-3 rounded-2xl border border-[#d7e0db] bg-white p-3.5 text-left shadow-[0_1px_0_rgba(0,53,39,0.04)] transition-[border-color,box-shadow] hover:border-[#006c49]/40 hover:shadow-[0_10px_24px_-18px_rgba(0,53,39,0.5)] active:bg-[#f6f8f7] dark:border-white/[0.08] dark:bg-[#111] dark:hover:border-[#6ffbbe]/30 dark:active:bg-white/[0.04]"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#003527] to-[#006c49] text-white">
                <Store className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[14px] font-semibold text-[#14261e] dark:text-white">
                    {branch.name}
                  </span>
                  {branch.isMain ? (
                    <span className="shrink-0 rounded-full bg-[#ffc220]/25 px-1.5 py-px text-[10px] font-semibold text-[#7a5a00] dark:text-[#ffc220]">
                      Main
                    </span>
                  ) : null}
                </span>
                {place ? (
                  <span className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#7a8c84]">
                    <MapPin className="size-3 shrink-0" aria-hidden />
                    <span className="truncate">{place}</span>
                  </span>
                ) : null}
                {s ? (
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                    <span className="font-semibold tabular-nums text-[#006c49] dark:text-[#6ffbbe]">
                      {formatGhs(s.todaySalesGhs ?? 0)} today
                    </span>
                    <span className="tabular-nums text-[#7a8c84]">
                      {s.todayTransactions ?? 0} {s.todayTransactions === 1 ? "sale" : "sales"}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-[#7a8c84]">
                      <Package className="size-3" aria-hidden />
                      {s.productCount ?? 0}
                    </span>
                    {(s.lowStockCount ?? 0) > 0 ? (
                      <span className="inline-flex items-center gap-1 font-medium tabular-nums text-amber-700 dark:text-amber-400">
                        <AlertTriangle className="size-3" aria-hidden />
                        {s.lowStockCount} low
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-[#006c49] dark:text-[#6ffbbe]">
                {actionLabel}
                <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Full-panel replacement for "Select a branch" empty states: says why a branch is
 * needed, then lists the branches so one tap opens the page for that branch.
 */
export function BranchPickerPanel({
  title = "Choose a branch",
  description,
  className = "",
}: {
  title?: string;
  description: string;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-4xl ${className}`}>
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#006c49]/10 text-[#006c49] dark:bg-[#6ffbbe]/15 dark:text-[#6ffbbe]">
          <Store className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold text-[#14261e] dark:text-white">{title}</h2>
          <p className="mt-0.5 text-[13px] leading-relaxed text-[#7a8c84]">{description}</p>
        </div>
      </div>
      <BranchCardGrid />
    </div>
  );
}
