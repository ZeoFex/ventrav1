import { LandingFeatures } from "@/app/components/landing/features";
import { LandingAnalytics } from "@/app/components/landing/analytics";
import { LandingOrders } from "@/app/components/landing/orders";
import { LandingSecurity } from "@/app/components/landing/security";
import { SiteFooter } from "@/app/components/landing/site-footer";
import { Metadata } from "next";
import { ReviewsSection } from "@/app/components/landing/reviews-section";

export const metadata: Metadata = {
  title: "Features",
  description: "What VentraPOS can do: selling at the till, stock and expiry tracking, suppliers, expenses, reports, staff and more than one branch.",
};

export default function FeaturesPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <main className="flex-1 pt-8">
        <LandingFeatures />
        <LandingAnalytics />
        <LandingOrders />
        <LandingSecurity />
        <ReviewsSection page="features" />
      </main>
      <SiteFooter />
    </div>
  );
}
