import { LandingPricing } from "@/app/components/landing/pricing";
import { SiteFooter } from "@/app/components/landing/site-footer";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare Plans",
  description: "Identify the best VentraPOS plan for your business. Compare Features, Staff Management, and Reporting across all our subscription tiers.",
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
