import type { PreferenceOption, ShopVariation } from "@/app/shop/shop-preferences";

export type Listing = {
  id: string;
  name: string;
  priceGhs: string;
  imageSrc: string | null;
  categoryName: string;
  shopName: string;
  shopId: string;
  shopType: string;
  region: string;
  place: string;
  sellable: number;
  variations?: ShopVariation[];
};

export type CartChoice = PreferenceOption & { group: string };

export type CartLine = Listing & {
  qty: number;
  lineKey: string;
  choices: CartChoice[];
  unitPriceGhs: string;
};

export type SortKey = "recommended" | "price-asc" | "price-desc" | "name";

export const SORT_LABELS: Record<SortKey, string> = {
  recommended: "Recommended",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  name: "Name: A to Z",
};

/** Items at or below this count show a "Only N left" nudge on the card. */
export const LOW_STOCK = 5;

export function formatGhs(n: number): string {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    minimumFractionDigits: 2,
  }).format(n);
}
