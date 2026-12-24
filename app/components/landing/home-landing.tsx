import { LandingHero } from "./hero";
import { ShopHere } from "./shop-here";
import { LandingWhatItDoes } from "./what-it-does";
import { LandingFeatures } from "./features";
import { LandingAnalytics } from "./analytics";
import { LandingOrders } from "./orders";
import { LandingSecurity } from "./security";
import { LandingWalkthrough } from "./walkthrough";
import { LandingPricing } from "./pricing";
import { LandingFaq } from "./faq";
import { ReviewsSection } from "./reviews-section";
import { SiteFooter } from "./site-footer";
import { TopBar } from "./module-gateway";
import { NavigatorOverlayHost } from "@/app/components/navigator/navigator-overlay";

/**
 * The VentraPOS homepage: what it does, who it is for, prices and reviews.
 * Shown at "/" to signed-out web visitors and at /home for everyone.
 * The same top bar as the Navigator, so Navigator (before Help) is always one click away.
 */
export function HomeLanding({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="sticky top-0 z-40">
        <TopBar isAuthenticated={isAuthenticated} />
      </div>
      <NavigatorOverlayHost isAuthenticated={isAuthenticated} />
      <LandingHero isAuthenticated={isAuthenticated} />
      <LandingWhatItDoes />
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
