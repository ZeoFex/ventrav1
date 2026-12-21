import { LandingPricing } from "@/app/components/landing/pricing";
import { SiteFooter } from "@/app/components/landing/site-footer";
import { Metadata } from "next";
import { ReviewsSection } from "@/app/components/landing/reviews-section";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Simple, transparent pricing that grows with your business. Choose the plan that fits your needs, from small shops to large retail chains.",
};

export default function PricingPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <main className="flex-1 pt-8">
        <LandingPricing />
        <ReviewsSection page="pricing" />
      </main>
      <SiteFooter />
    </div>
  );
}
