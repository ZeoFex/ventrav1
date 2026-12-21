export const PLAN_IDS = ["starter", "shop", "growth", "pro"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

/**
 * How long one payment covers. Prices are VAT-inclusive: the shop pays exactly what it sees.
 * semiannual = 6 months at 10% off; annually = 12 months for the price of 10 (2 months free).
 */
export const BILLING_CYCLES = ["monthly", "semiannual", "annually"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export function isBillingCycle(value: unknown): value is BillingCycle {
  return typeof value === "string" && (BILLING_CYCLES as readonly string[]).includes(value);
}

export const CYCLE_MONTHS: Record<BillingCycle, number> = {
  monthly: 1,
  semiannual: 6,
  annually: 12,
};

/** Codes used inside Paystack references: vpn_{bid}_{ts}_{plan}_{cycle}. */
export const PLAN_REF_CODES: Record<PlanId, string> = {
  starter: "sta",
  shop: "sho",
  growth: "gro",
  pro: "pro",
};
export const CYCLE_REF_CODES: Record<BillingCycle, string> = {
  monthly: "mon",
  semiannual: "six",
  annually: "ann",
};

export const CYCLE_LABELS: Record<BillingCycle, { short: string; per: string; deal?: string }> = {
  monthly: { short: "Monthly", per: "/ month" },
  semiannual: { short: "6 months", per: "/ 6 months", deal: "10% off" },
  annually: { short: "12 months", per: "/ year", deal: "2 months free" },
};

/** Max active branches per subscription tier (enforced on branch create). */
export const MAX_BRANCHES_BY_PLAN: Record<PlanId, number> = {
  starter: 1,
  shop: 2,
  growth: 5,
  pro: 5,
};

/** Monthly add-on price per admin-granted extra branch (GHS). */
export const BRANCH_ADDON_PRICE_MONTHLY_GHS = 50;

export function getEffectiveMaxBranches(
  plan: PlanId,
  paidExtraBranches = 0,
): number {
  return (MAX_BRANCHES_BY_PLAN[plan] ?? 1) + Math.max(0, paidExtraBranches);
}

export function getBranchAddonPriceGhs(
  paidExtraBranches: number,
  cycle: BillingCycle,
): number {
  const monthly = BRANCH_ADDON_PRICE_MONTHLY_GHS * Math.max(0, paidExtraBranches);
  return monthly * CYCLE_MONTHS[cycle];
}

/** Free trial length for Shop and Growth signups (days). */
export const PREMIUM_TRIAL_DAYS = 14;

/** @deprecated Starter is free forever — no trial period. Kept for legacy session fallbacks. */
export const STARTER_TRIAL_DAYS = 0;

export interface Plan {
  id: PlanId;
  name: string;
  badge?: string;
  description: string;
  bestFor: string;
  /** GHS, VAT included. */
  priceMonthly: number;
  /** GHS for 6 months, VAT included (10% off six monthly payments). */
  priceSemiannual: number;
  /** GHS for 12 months, VAT included (2 months free). */
  priceAnnually: number;
  highlighted: boolean;
  trialDays: number;
  features: string[];
  /** Not a self-serve package. The card asks the shop to hire VentraPOS or commission a custom build. */
  custom?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    badge: "Free Forever",
    description:
      "Digital POS for small shops — free, no monthly fee.",
    bestFor: "Small businesses moving from manual records to digital operations.",
    priceMonthly: 0,
    priceSemiannual: 0,
    priceAnnually: 0,
    highlighted: false,
    trialDays: 0,
    features: [
      "1 branch",
      "POS checkout",
      "Digital receipts",
      "Product catalog",
      "View current stock quantities",
      "Basic stock increase/decrease tracking",
      "Up to 2 staff accounts",
    ],
  },
  {
    id: "shop",
    name: "Shop",
    description: "Everything a busy shop needs to sell, track stock and see its profit, in up to two branches.",
    bestFor: "A shop with one or two locations that wants reports, barcodes, customers and expenses in one place.",
    priceMonthly: 119,
    priceSemiannual: 643,
    priceAnnually: 1190,
    highlighted: false,
    trialDays: PREMIUM_TRIAL_DAYS,
    features: [
      "Everything in Starter",
      "Up to 2 branches",
      "Up to 5 staff accounts",
      "Customer management",
      "Supplier management",
      "Expense tracking",
      "Sales reports",
      "Inventory reports",
      "Profit and loss summaries",
      "Barcode support",
      "Expiry and batch tracking",
      "Refunds and returns",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    badge: "Most Popular",
    description: "The full VentraPOS toolkit for growing shops, including branches, register controls and approvals.",
    bestFor: "Growing SMEs that need the complete shop system, reporting, and branch management.",
    priceMonthly: 210,
    priceSemiannual: 1134,
    priceAnnually: 2100,
    highlighted: true,
    trialDays: PREMIUM_TRIAL_DAYS,
    features: [
      "Everything in Shop",
      "Unlimited staff accounts",
      "Up to 5 branches",
      "Stock transfers between branches",
      "Advanced staff roles and permissions",
      "Cashier performance tracking",
      "Business analytics",
      "Zuri assistant",
      "Cash reconciliation",
      "Approval workflows",
      "Restricted discounts",
      "Register open and close",
      "Multi-terminal POS",
      "Z-reports and audit logs",
      "Priority support",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    badge: "Custom",
    description:
      "Hire VentraPOS to run the system with you, or let us build a custom one for your business.",
    bestFor: "Shops that want a team on the ground, or a system built around how they work.",
    priceMonthly: 0,
    priceSemiannual: 0,
    priceAnnually: 0,
    highlighted: false,
    trialDays: 0,
    custom: true,
    features: [
      "Hire our team to set up and run VentraPOS with you",
      "Or we build a custom system for your shop",
    ],
  },
];

export function isValidPlanId(value: string): value is PlanId {
  return (PLAN_IDS as readonly string[]).includes(value);
}

/** Price in GHS (VAT included) for one payment of this plan and cycle. */
export function getPlanPrice(plan: Pick<Plan, "priceMonthly" | "priceSemiannual" | "priceAnnually">, cycle: BillingCycle): number {
  if (cycle === "semiannual") return plan.priceSemiannual;
  if (cycle === "annually") return plan.priceAnnually;
  return plan.priceMonthly;
}

/** What the shop saves on a longer cycle compared with paying monthly (GHS). */
export function getCycleSaving(plan: Pick<Plan, "priceMonthly" | "priceSemiannual" | "priceAnnually">, cycle: BillingCycle): number {
  return Math.max(0, plan.priceMonthly * CYCLE_MONTHS[cycle] - getPlanPrice(plan, cycle));
}

export function getPlanById(id: PlanId): Plan {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) throw new Error(`Unknown plan: ${id}`);
  return plan;
}

export function getPlanSignupLabel(planId: PlanId): string {
  const plan = getPlanById(planId);
  if (plan.custom) return `${plan.name} — Custom`;
  if (planId === "starter") return `${plan.name} — Free Forever`;
  return `${plan.name} — ${plan.trialDays}-Day Free Trial`;
}

export function getPlanCtaLabel(planId: PlanId): string {
  if (planId === "starter") return "Get Started Free";
  if (planId === "shop") return "Start Shop Trial";
  if (planId === "growth") return "Start Growth Trial";
  return "Talk to us";
}

/** Paid self-serve plans that start with a free trial. */
export function isPaidSelfServePlan(planId: string): planId is "shop" | "growth" {
  return planId === "shop" || planId === "growth";
}

export function planHasTrialCountdown(planId: PlanId): boolean {
  return isPaidSelfServePlan(planId);
}
