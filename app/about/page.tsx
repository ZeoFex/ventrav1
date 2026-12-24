import { SiteFooter } from "@/app/components/landing/site-footer";
import {
  BarChart3,
  Cloud,
  Headphones,
  Layers,
  Package,
  Receipt,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { ReviewsSection } from "@/app/components/landing/reviews-section";
import { ThemedSectionImage, type SectionImage } from "./system-shot";

export const metadata: Metadata = {
  title: "About VentraPOS",
  description:
    "VentraPOS is shop software made in Ghana by ZeoFex. Sell at the till, keep stock right, pay suppliers, track expenses and see your profit, all in one app.",
};

const featureItems: {
  title: string;
  description: string;
  icon: LucideIcon;
  image: SectionImage;
}[] = [
  {
    title: "Sales",
    description:
      "Every sale is recorded as it happens, with who sold it, how it was paid and what was given back.",
    icon: Receipt,
    image: {
      type: "single",
      src: "/aboutventrapos/mobileScanner.webp",
      alt: "VentraPOS mobile barcode scanner for fast sales and checkout",
    },
  },
  {
    title: "Stock",
    description:
      "Stock goes down with each sale and up with each delivery. You get a warning before an item runs out.",
    icon: Package,
    image: {
      type: "theme",
      light: "/aboutventrapos/productlistwhitebg.webp",
      dark: "/aboutventrapos/productList.webp",
      alt: "VentraPOS product catalog and inventory management",
    },
  },
  {
    title: "Suppliers",
    description:
      "Keep each supplier's details, what you ordered, what arrived and what you still owe.",
    icon: Truck,
    image: {
      type: "theme",
      light: "/aboutventrapos/suplieritemsrecordsonwhitescreen.webp",
      dark: "/aboutventrapos/suplieritemsrecords.webp",
      alt: "VentraPOS supplier records and purchase history",
    },
  },
  {
    title: "Expense Tracking",
    description:
      "Record rent, light bills, salaries and transport, so your profit figure is the real one.",
    icon: Wallet,
    image: {
      type: "single",
      src: "/aboutventrapos/expensistracker.webp",
      alt: "VentraPOS expense reports and cost tracking",
    },
  },
  {
    title: "Customer Management",
    description:
      "Know your regular customers, what they buy and who owes you money.",
    icon: Users,
    image: {
      type: "single",
      src: "/aboutventrapos/searchengineontablet.webp",
      alt: "VentraPOS customer search and relationship management on tablet",
    },
  },
  {
    title: "Business Insights",
    description:
      "Daily sales, profit by product and stock value, ready to download.",
    icon: BarChart3,
    image: {
      type: "single",
      src: "/aboutventrapos/summaryReport.webp",
      alt: "VentraPOS sales summary reports and analytics dashboard",
    },
  },
];

const whyChooseItems: {
  title: string;
  description: string;
  icon: LucideIcon;
  image?: SectionImage;
}[] = [
  {
    title: "Easy to learn",
    description: "A new cashier can make a sale after a few minutes of showing.",
    icon: Sparkles,
  },
  {
    title: "Safe with your data",
    description: "Each worker has their own login, passwords are never stored as text, and each shop's records are kept apart.",
    icon: ShieldCheck,
  },
  {
    title: "Open it anywhere",
    description: "Check today's sales from your phone while you are away from the shop.",
    icon: Cloud,
  },
  {
    title: "Grows with you",
    description:
      "Start with one shop on the free plan and add branches when you open them.",
    icon: Layers,
    image: {
      type: "theme",
      light: "/aboutventrapos/branchesdesktopwhitebg.webp",
      dark: "/aboutventrapos/branchesDesktop.webp",
      alt: "VentraPOS multi-branch management across locations",
    },
  },
  {
    title: "People you can call",
    description: "Our team is in Ghana. Call, email or chat with us from the dashboard.",
    icon: Headphones,
    image: {
      type: "single",
      src: "/aboutventrapos/dedicated-support.webp",
      alt: "ZeoFex contact page showing office, email, phone, and studio support options",
    },
  },
];

function FeatureCard({
  title,
  description,
  icon: Icon,
  image,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  image?: SectionImage;
}) {
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-border/50 bg-background shadow-sm transition-colors hover:border-[#006c49]/25 sm:rounded-3xl dark:hover:border-[#6ffbbe]/20">
      {image && (
        <figure className="relative aspect-[16/10] w-full shrink-0 bg-[#f0faf6] dark:bg-[#0a1f18]">
          <ThemedSectionImage
            image={image}
            className="object-contain p-2 sm:p-3"
          />
        </figure>
      )}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#003527]/8 text-[#006c49] dark:bg-[#003527]/40 dark:text-[#6ffbbe]">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground sm:text-lg">
          {title}
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground sm:text-[15px]">
          {description}
        </p>
      </div>
    </li>
  );
}

function SectionHeading({
  title,
  centered = false,
}: {
  title: string;
  centered?: boolean;
}) {
  return (
    <div className={centered ? "mx-auto max-w-3xl text-center" : "max-w-2xl"}>
      <h2 className="font-[family-name:var(--font-display)] text-[clamp(1.5rem,4.5vw,2.25rem)] font-semibold leading-tight text-foreground lg:text-3xl">
        {title}
      </h2>
    </div>
  );
}

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/40 pt-12 pb-12 sm:pt-14 sm:pb-16 md:pt-16 md:pb-20 lg:pt-20 lg:pb-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#006c49_0%,transparent_40%)] opacity-[0.06] dark:opacity-20" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12 xl:gap-16">
            <div className="text-center lg:text-left">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#006c49]/25 bg-[#003527]/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#006c49] dark:border-[#006c49]/20 dark:bg-[#003527]/30 dark:text-[#6ffbbe] sm:mb-6 sm:px-4 sm:py-1.5 sm:text-xs">
                <span
                  className="size-1.5 shrink-0 rounded-full bg-[#006c49] dark:bg-[#6ffbbe]"
                  aria-hidden
                />
                About VentraPOS
              </div>
              <h1 className="mx-auto mb-4 max-w-[22ch] font-[family-name:var(--font-display)] text-[clamp(1.75rem,6.5vw,3.5rem)] font-semibold leading-[1.12] tracking-tight text-foreground sm:mb-6 sm:max-w-4xl lg:mx-0 lg:max-w-none lg:text-6xl lg:font-extrabold">
                Shop software made in Ghana
              </h1>
              <p className="mx-auto max-w-xl text-[15px] leading-relaxed text-muted-foreground sm:max-w-2xl sm:text-lg md:max-w-3xl md:text-xl lg:mx-0">
                VentraPOS helps shops sell, keep stock right, pay suppliers, track expenses
                and see their profit. It is made by ZeoFex, a software company in Ghana.
              </p>
            </div>

            <figure className="relative mx-auto mt-10 aspect-[16/10] w-full max-w-xl overflow-hidden rounded-2xl bg-[#f0faf6] shadow-[0_20px_50px_-16px_rgba(0,53,39,0.25)] ring-1 ring-[#006c49]/20 sm:rounded-3xl lg:mt-0 lg:max-w-none dark:bg-[#0a1f18] dark:ring-border/40">
              <ThemedSectionImage
                image={{
                  type: "single",
                  src: "/aboutventrapos/dashboardhomepage.webp",
                  alt: "VentraPOS dashboard homepage on MacBook showing sales and activity",
                }}
                priority
                className="object-contain p-2 sm:p-4"
              />
            </figure>
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="bg-background py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <article className="md:grid md:grid-cols-2 md:items-center md:gap-8 lg:gap-12">
            <div className="flex flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-[#003527] to-[#006c49] shadow-[0_20px_50px_-16px_rgba(0,53,39,0.4)] ring-1 ring-[#006c49]/35 sm:rounded-3xl md:contents md:overflow-visible md:rounded-none md:bg-transparent md:shadow-none md:ring-0">
              <div className="relative aspect-[16/10] min-h-[200px] w-full shrink-0 bg-[#f0faf6] dark:bg-[#0a1f18] sm:min-h-[220px] md:order-1 md:aspect-auto md:min-h-[300px] md:h-[300px] md:overflow-hidden md:rounded-3xl md:shadow-[0_12px_40px_-16px_rgba(0,108,73,0.25)] md:ring-1 md:ring-[#006c49]/20 lg:h-[360px] dark:md:bg-surface-elevated dark:md:ring-border/40">
                <ThemedSectionImage
                  image={{
                    type: "single",
                    src: "/aboutventrapos/featureSummary.webp",
                    alt: "VentraPOS platform features overview on laptop",
                  }}
                  priority
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#003527]/50 to-transparent md:hidden"
                />
              </div>

              <div className="border-t border-white/10 px-5 py-5 sm:px-6 sm:py-7 md:order-2 md:rounded-[2.5rem] md:border-0 md:bg-gradient-to-br md:from-[#003527] md:to-[#006c49] md:p-8 md:shadow-[0_16px_40px_-12px_rgba(0,53,39,0.35)] md:ring-1 md:ring-[#006c49]/40 lg:p-10">
                <h2 className="mb-4 font-[family-name:var(--font-display)] text-lg font-semibold leading-tight text-white sm:text-xl lg:text-2xl">
                  Our Story
                </h2>
                <div className="space-y-4 text-[14px] leading-[1.65] text-white/90 sm:text-[15px] lg:text-base lg:leading-relaxed">
                  <p>
                    We started VentraPOS because most shops around us still ran on exercise
                    books and memory.
                  </p>
                  <p>
                    Owners could not say how much they made last month, which items were
                    running out, or how much a supplier was owed. Big supermarkets have
                    software for this. Small shops could not afford it, or it did not fit how
                    they work.
                  </p>
                  <p>
                    So we built one for them: priced in cedis, with a free plan, mobile money,
                    and a till that keeps working when the internet goes off. We keep
                    improving it based on what shop owners tell us.
                  </p>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Our Features */}
      <section className="border-y border-border/40 bg-[#f0faf6]/60 py-12 dark:bg-[#003527]/10 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <SectionHeading title="What it does" centered />
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground sm:text-base">
              Sales, stock, suppliers, expenses, customers and reports, in one
              place.
            </p>
          </div>

          <ul className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {featureItems.map((item) => (
              <FeatureCard key={item.title} {...item} />
            ))}
          </ul>
        </div>
      </section>

      {/* Why Businesses Choose VentraPOS */}
      <section className="border-t border-border/40 bg-muted/30 py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading title="Why shops choose VentraPOS" centered />

          <ul className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {whyChooseItems.map((item) => (
              <FeatureCard key={item.title} {...item} />
            ))}
          </ul>
        </div>
      </section>

      <ReviewsSection page="about" />

      {/* Closing Statement */}
      <section className="relative overflow-hidden bg-[#003527] px-4 py-14 text-center text-white sm:px-6 sm:py-20 lg:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,#006c49_0%,transparent_55%)] opacity-20"
        />
        <div className="relative z-10 mx-auto max-w-2xl lg:max-w-3xl">
          <h2 className="mb-4 font-[family-name:var(--font-display)] text-[clamp(1.5rem,5.5vw,2.25rem)] font-semibold leading-tight sm:mb-6 lg:text-4xl">
            Know what your shop is doing, even when you are not there.
          </h2>
          <p className="text-[15px] leading-relaxed text-white/85 sm:text-lg">
            Start free today, and talk to us if you get stuck.
          </p>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
