"use client";

import { useEffect, useRef } from "react";
import { CatalogProductImage } from "./catalog-product-image";
import { unitShort } from "@/app/lib/product-units";
import { renderLabelBarcode } from "@/app/lib/barcode-render";

export type BarcodeItemProps = {
  sku: string;
  name?: string;
  description?: string;
  imageSrc?: string;
  priceGhs?: number | "";
  unit?: string;
  /** @deprecated Labels now use fixed retail proportions; kept for callers. */
  width?: number;
  /** @deprecated */
  height?: number;
  /** @deprecated */
  fontSize?: number;
  className?: string;
};

export function BarcodeItem({
  sku,
  name,
  description,
  imageSrc,
  priceGhs,
  unit,
  className,
}: BarcodeItemProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    renderLabelBarcode(svg, sku, { lineColor: "#000000" });
  }, [sku]);

  const unitLabel = unit ? unitShort(unit) : null;

  return (
    <div className={`text-black ${className ?? ""}`}>
      {imageSrc ? (
        <div className="mb-2 flex justify-center">
          <span className="relative block size-12 shrink-0 overflow-hidden rounded-lg">
            <CatalogProductImage
              src={imageSrc}
              alt={name || "Product"}
              className="size-full object-cover"
            />
          </span>
        </div>
      ) : null}
      {name ? (
        <div className="mb-0.5 truncate text-center text-[10px] font-bold uppercase leading-tight">
          {name}
        </div>
      ) : null}
      {description ? (
        <div className="mb-1 line-clamp-2 text-center text-[9px] text-muted-foreground leading-tight">
          {description}
        </div>
      ) : null}
      <svg
        ref={svgRef}
        className="barcode-svg mx-auto block h-auto w-full max-w-[44mm] bg-white"
      />
      {typeof priceGhs === "number" && (
        <div className="mt-1 text-center text-[11px] font-bold tabular-nums">
          GHS {priceGhs.toFixed(2)}
          {unitLabel ? <span className="font-normal text-muted-foreground"> / {unitLabel}</span> : null}
        </div>
      )}
    </div>
  );
}
