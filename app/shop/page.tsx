import type { Metadata } from "next";
import { SiteFooter } from "@/app/components/landing/site-footer";
import { ShopMarket } from "./shop-market";

export const metadata: Metadata = {
  title: "Shop here",
  description: "Everything you need is here. Browse shops, categories, and place an order.",
};

export default function ShopPage() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-[#fff] dark:bg-[#0c0c0c]">
      <main className="flex min-h-0 flex-1 flex-col">
        <ShopMarket />
      </main>
      <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
        <SiteFooter />
      </div>
    </div>
  );
}
