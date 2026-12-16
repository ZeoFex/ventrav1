"use client";

import { LayoutGrid, List, Plus } from "lucide-react";
import { CatalogProductImage } from "../../products/catalog-product-image";
import { type ProductRow } from "../../products/types";
import { formatGhs } from "@/app/lib/catalog-utils";
import { formatQuantity, unitShort } from "@/app/lib/product-units";

const rowGrid =
  "grid w-full grid-cols-[2.75rem_minmax(0,1fr)_auto_2rem] items-center gap-2.5 min-h-[58px] sm:min-h-0 sm:grid-cols-[2.75rem_minmax(0,1fr)_5.5rem_6.5rem_2.75rem] sm:gap-4";

export function PosProductCard({
  product,
  onAdd,
  availableStock,
  inCartQty = 0,
}: {
  product: ProductRow;
  onAdd: () => void;
  availableStock?: number;
  /** Units of this product already in the sale, all variations. */
  inCartQty?: number;
}) {
  const stockToDisplay = Number.isFinite(availableStock as number)
    ? (availableStock as number)
    : Number(product.stock) || 0;
  const isLowOrOversold = stockToDisplay <= 0;
  const unitLabel = unitShort(product.unit);
  const stockLabel = formatQuantity(stockToDisplay, product.unit);

  return (
    <button
      type="button"
      onClick={onAdd}
      className={`${rowGrid} border-b border-[#edf1ef] px-0 py-2.5 text-left transition-colors last:border-b-0 sm:px-4 sm:py-3 dark:border-white/[0.06] hover:bg-[#f6f8f7] active:bg-[#eef3f0] dark:hover:bg-white/[0.04] dark:active:bg-white/[0.06]`}
      aria-label={`Add ${product.name}`}
    >
      <div className="relative size-11 shrink-0 overflow-visible">
      <div className="size-11 overflow-hidden rounded-xl bg-[#f3f6f4] ring-1 ring-[#e4ebe6] dark:bg-[#1a1a1a] dark:ring-white/[0.08] sm:rounded-lg">
        {product.imageSrc ? (
          <CatalogProductImage
            src={product.imageSrc}
            alt=""
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <span className="font-[family-name:var(--font-display)] text-[15px] font-semibold uppercase text-[#006c49]/35 dark:text-[#6ffbbe]/35">
              {product.name.charAt(0)}
            </span>
          </div>
        )}
      </div>
      {inCartQty > 0 ? (
        <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#003527] px-1 text-[10px] font-bold text-white tabular-nums ring-2 ring-white dark:bg-[#6ffbbe] dark:text-[#003527] dark:ring-[#111]">
          {formatQuantity(inCartQty, product.unit)}
        </span>
      ) : null}
      </div>

      <span className="min-w-0">
        <span className="block truncate font-[family-name:var(--font-display)] text-[15px] font-semibold leading-snug tracking-tight text-[#14261e] dark:text-white sm:text-[15px]">
          {product.name}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 sm:hidden">
          <span
            className={`inline-flex items-center rounded-full px-1.5 py-px text-[10px] font-semibold tabular-nums ${
              isLowOrOversold
                ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                : "bg-[#e7f4ee] text-[#0f6a4a] dark:bg-[#6ffbbe]/12 dark:text-[#6ffbbe]"
            }`}
          >
            {isLowOrOversold ? `Out of stock · ${stockLabel}` : stockLabel}
          </span>
        </span>
      </span>

      <span className="shrink-0 whitespace-nowrap text-right sm:hidden">
        <span className="block font-[family-name:var(--font-display)] text-[16px] font-bold leading-none tabular-nums tracking-tight text-[#006c49] dark:text-[#6ffbbe]">
          {formatGhs(Number(product.priceGhs))}
        </span>
        {unitLabel ? (
          <span className="mt-0.5 block text-[10px] font-medium text-[#7a8c84] dark:text-muted-foreground">
            /{unitLabel}
          </span>
        ) : null}
      </span>

      <span
        className={`hidden truncate text-right text-[13px] tabular-nums sm:block sm:text-[14px] ${
          isLowOrOversold
            ? "font-medium text-red-600 dark:text-red-400"
            : "font-medium text-[#006c49] dark:text-[#6ffbbe]"
        }`}
      >
        {stockLabel}
      </span>

      <span className="hidden truncate text-right font-[family-name:var(--font-display)] text-[15px] font-bold tabular-nums tracking-tight text-[#006c49] sm:block dark:text-[#6ffbbe]">
        {formatGhs(Number(product.priceGhs))}
        {unitLabel ? (
          <span className="ml-0.5 hidden text-[11px] font-medium text-muted-foreground sm:inline">
            /{unitLabel}
          </span>
        ) : null}
      </span>

      <span
        className="inline-flex size-8 items-center justify-center justify-self-end rounded-full bg-[#006c49] text-white shadow-[0_1px_2px_rgba(0,53,39,0.18)] dark:bg-[#6ffbbe] dark:text-[#003527] dark:shadow-none sm:size-9 sm:rounded-md sm:bg-[#006c49]/10 sm:text-[#006c49] sm:shadow-none sm:ring-1 sm:ring-[#006c49]/15 dark:sm:bg-[#6ffbbe]/15 dark:sm:text-[#6ffbbe] dark:sm:ring-[#6ffbbe]/25"
        aria-hidden
      >
        <Plus className="size-3.5 sm:size-4" strokeWidth={2.5} />
      </span>
    </button>
  );
}

export function PosProductTableHeader() {
  return (
    <div
      className={`${rowGrid} hidden shrink-0 border-b border-[#e5e7eb] bg-[#f7f8f9] px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground sm:grid sm:px-4 sm:py-2.5 sm:text-[12px] dark:border-white/[0.08] dark:bg-[#141414]`}
    >
      <span aria-hidden />
      <span>Item</span>
      <span className="hidden text-right sm:block">In stock</span>
      <span className="hidden text-right sm:block">Price</span>
      <span className="sr-only">Add</span>
    </div>
  );
}

export type PosProductView = "grid" | "list";

/**
 * Tile for the POS product grid: big tap target, photo first, price you can read
 * from arm's length. Tapping anywhere adds one unit (or opens variations).
 */
export function PosProductTile({
  product,
  onAdd,
  availableStock,
  inCartQty = 0,
}: {
  product: ProductRow;
  onAdd: () => void;
  availableStock?: number;
  inCartQty?: number;
}) {
  const stock = Number.isFinite(availableStock as number)
    ? (availableStock as number)
    : Number(product.stock) || 0;
  const out = stock <= 0;
  const low = !out && stock <= Math.max(1, Number(product.reorderAt) || 0);
  const unitLabel = unitShort(product.unit);
  const options = product.variations?.length ?? 0;

  return (
    <button
      type="button"
      onClick={onAdd}
      aria-label={`Add ${product.name}${inCartQty > 0 ? `, ${inCartQty} in sale` : ""}`}
      className={`group relative flex h-full w-full flex-col overflow-hidden rounded-2xl bg-[#fff] text-left ring-1 transition-[transform,box-shadow] duration-150 active:scale-[0.97] dark:bg-[#151515] ${
        inCartQty > 0
          ? "ring-2 ring-[#006c49] shadow-[0_10px_24px_-16px_rgba(0,108,73,0.7)] dark:ring-[#6ffbbe]"
          : "ring-black/[0.06] hover:shadow-[0_12px_28px_-18px_rgba(0,53,39,0.45)] dark:ring-white/[0.07]"
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f1f4f2] dark:bg-[#1c1c1c]">
        {product.imageSrc ? (
          <CatalogProductImage src={product.imageSrc} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-[#eef5f1] to-[#e2ece6] dark:from-[#1a1f1d] dark:to-[#141816]">
            <span className="font-[family-name:var(--font-display)] text-[28px] font-bold uppercase text-[#006c49]/30 dark:text-[#6ffbbe]/25">
              {product.name.slice(0, 2)}
            </span>
          </div>
        )}
        {out ? (
          <span className="absolute inset-0 flex items-center justify-center bg-white/60 dark:bg-black/55">
            <span className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white">Out of stock</span>
          </span>
        ) : null}
        {inCartQty > 0 ? (
          <span className="absolute left-2 top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-[#003527] px-2 text-[12px] font-bold text-white tabular-nums shadow-md dark:bg-[#6ffbbe] dark:text-[#003527]">
            ×{formatQuantity(inCartQty, product.unit)}
          </span>
        ) : null}
        {options > 0 ? (
          <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-sm">
            {options} options
          </span>
        ) : null}
        <span
          aria-hidden
          className="absolute bottom-2 right-2 flex size-9 items-center justify-center rounded-full bg-[#006c49] text-white shadow-[0_6px_14px_-6px_rgba(0,53,39,0.8)] transition-transform group-hover:scale-105 dark:bg-[#6ffbbe] dark:text-[#003527]"
        >
          <Plus className="size-[18px]" strokeWidth={2.75} />
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <span className="line-clamp-2 min-h-[2.5em] font-[family-name:var(--font-display)] text-[13.5px] font-semibold leading-tight text-[#14261e] dark:text-white">
          {product.name}
        </span>
        <span className="mt-auto flex items-end justify-between gap-2">
          <span className="font-[family-name:var(--font-display)] text-[16px] font-bold leading-none tabular-nums tracking-tight text-[#006c49] dark:text-[#6ffbbe]">
            {formatGhs(Number(product.priceGhs))}
            {unitLabel ? <span className="ml-0.5 text-[10.5px] font-medium text-[#7a8c84]">/{unitLabel}</span> : null}
          </span>
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums ${
              out
                ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                : low
                  ? "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
                  : "bg-[#eef3f0] text-[#4d6159] dark:bg-white/[0.06] dark:text-zinc-400"
            }`}
          >
            {out ? "None left" : `${formatQuantity(stock, product.unit)} left`}
          </span>
        </span>
      </div>
    </button>
  );
}

export function PosProductTileSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-[#fff] ring-1 ring-black/[0.06] dark:bg-[#151515] dark:ring-white/[0.07]">
      <div className="aspect-[4/3] animate-pulse bg-[#edf1ef] dark:bg-muted" />
      <div className="space-y-2 p-3">
        <div className="h-3.5 w-4/5 animate-pulse rounded bg-[#edf1ef] dark:bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-[#edf1ef] dark:bg-muted" />
      </div>
    </div>
  );
}

export function PosProductViewToggle({
  view,
  onChange,
}: {
  view: PosProductView;
  onChange: (view: PosProductView) => void;
}) {
  const item = (value: PosProductView, label: string, Icon: typeof LayoutGrid) => (
    <button
      type="button"
      onClick={() => onChange(value)}
      aria-pressed={view === value}
      aria-label={label}
      title={label}
      className={`flex size-8 items-center justify-center rounded-md transition-colors ${
        view === value
          ? "bg-[#fff] text-[#006c49] shadow-sm dark:bg-white/10 dark:text-[#6ffbbe]"
          : "text-[#7a8c84] hover:text-[#14261e] dark:hover:text-white"
      }`}
    >
      <Icon className="size-4" />
    </button>
  );
  return (
    <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-[#e9eeeb] p-0.5 dark:bg-white/[0.06]">
      {item("grid", "Grid view", LayoutGrid)}
      {item("list", "List view", List)}
    </div>
  );
}
