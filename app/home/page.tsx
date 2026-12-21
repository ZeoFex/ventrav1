import type { Metadata } from "next";
import { LandingHero } from "../components/landing/hero";
import { ShopHere } from "../components/landing/shop-here";
import { LandingFeatures } from "../components/landing/features";
import { LandingAnalytics } from "../components/landing/analytics";
import { LandingOrders } from "../components/landing/orders";
import { LandingSecurity } from "../components/landing/security";
import { LandingWalkthrough } from "../components/landing/walkthrough";
import { LandingPricing } from "../components/landing/pricing";
import { LandingFaq } from "../components/landing/faq";
import { ReviewsSection } from "../components/landing/reviews-section";
import { SiteFooter } from "../components/landing/site-footer";

import { cookies } from "next/headers";
import { verifyAccessToken } from "@/server/auth/token-service";

export const metadata: Metadata = {
  title: "Home",
  description:
    "VentraPOS homepage. Manage sales, inventory, staff, and analytics from one place.",
};

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = (await cookieStore).get("__ventra_at")?.value;

  let isAuthenticated = false;

  if (token) {
    try {
      await verifyAccessToken(token);
      isAuthenticated = true;
    } catch {
      // invalid token
    }
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LandingHero isAuthenticated={isAuthenticated} />
      <ShopHere />
      <LandingFeatures />
      <LandingAnalytics />
      <LandingOrders />
      <LandingSecurity />
      <LandingWalkthrough />
      <LandingPricing />
      <ReviewsSection page="home" />
      <LandingFaq />
      <SiteFooter />
    </div>
  );
}
