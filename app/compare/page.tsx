import { LandingPricing } from "@/app/components/landing/pricing";
import { SiteFooter } from "@/app/components/landing/site-footer";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare Plans",
  description: "Compare the VentraPOS plans side by side: what each one includes, how many staff and branches, and the price.",
};

export default function ComparePage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <main className="flex-1 pt-8">
        <LandingPricing defaultShowCompare={true} />
      </main>
      <SiteFooter />
    </div>
  );
}
